/**
 * Resilient Origin Load Balancer, Request Coalescer (Singleflight),
 * Bounded Concurrency Pool, and Stale-While-Error Snapshot Cache.
 *
 * Distributes read traffic across multiple GitHub edge mirrors
 * (raw.githubusercontent.com, cdn.jsdelivr.net, and authenticated api.github.com),
 * tracks mirror health/latency with automatic circuit-breaking, deduplicates
 * concurrent cold fetches, and protects SSR against transient rate limits.
 */

export const CACHE_TAGS = {
  portfolio: "portfolio",
  projects: "portfolio-projects",
  certificates: "portfolio-certificates",
  expertise: "portfolio-expertise",
  affiliates: "portfolio-affiliates",
  blogs: "portfolio-blogs",
  messages: "portfolio-messages",
} as const;

export const DEFAULT_REVALIDATE_SECONDS = 120;

interface MirrorHealth {
  failures: number;
  circuitOpenUntil: number;
  avgLatencyMs: number;
}

interface SnapshotEntry {
  data: unknown;
  storedAt: number;
}

const mirrorHealthMap = new Map<string, MirrorHealth>();
const inFlightMap = new Map<string, Promise<unknown>>();
const staleSnapshotMap = new Map<string, SnapshotEntry>();

let roundRobinCursor = 0;

const CIRCUIT_BREAKER_MS = 60_000;
const STALE_MAX_AGE_MS = 30 * 60 * 1000; // 30 minutes stale-while-error safety net
const MAX_SNAPSHOT_ENTRIES = 64;
const DEFAULT_TIMEOUT_MS = 6_500;

function getMirrorHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "unknown";
  }
}

function recordMirrorSuccess(host: string, latencyMs: number) {
  const prev = mirrorHealthMap.get(host);
  const avgLatencyMs = prev ? prev.avgLatencyMs * 0.7 + latencyMs * 0.3 : latencyMs;
  mirrorHealthMap.set(host, {
    failures: 0,
    circuitOpenUntil: 0,
    avgLatencyMs,
  });
}

function recordMirrorFailure(host: string) {
  const prev = mirrorHealthMap.get(host) || {
    failures: 0,
    circuitOpenUntil: 0,
    avgLatencyMs: 800,
  };
  const failures = prev.failures + 1;
  mirrorHealthMap.set(host, {
    failures,
    // Circuit-break after 2 consecutive failures for 60 seconds
    circuitOpenUntil: failures >= 2 ? Date.now() + CIRCUIT_BREAKER_MS : 0,
    avgLatencyMs: prev.avgLatencyMs,
  });
}

function isMirrorHealthy(host: string): boolean {
  const health = mirrorHealthMap.get(host);
  if (!health) return true;
  if (health.circuitOpenUntil > Date.now()) return false;
  return true;
}

function setSnapshot(key: string, data: unknown) {
  if (staleSnapshotMap.size >= MAX_SNAPSHOT_ENTRIES) {
    const oldestKey = staleSnapshotMap.keys().next().value;
    if (oldestKey) staleSnapshotMap.delete(oldestKey);
  }
  staleSnapshotMap.set(key, { data, storedAt: Date.now() });
}

function getFreshOrStaleSnapshot<T>(key: string): T | null {
  const entry = staleSnapshotMap.get(key);
  if (!entry) return null;
  if (Date.now() - entry.storedAt > STALE_MAX_AGE_MS) {
    staleSnapshotMap.delete(key);
    return null;
  }
  return entry.data as T;
}

/**
 * Invalidate in-memory stale snapshots (called immediately after Admin mutations).
 */
export function invalidateOriginCache(keyPrefix?: string) {
  if (!keyPrefix) {
    staleSnapshotMap.clear();
    return;
  }
  for (const key of Array.from(staleSnapshotMap.keys())) {
    if (key.startsWith(keyPrefix)) {
      staleSnapshotMap.delete(key);
    }
  }
}

/**
 * Build load-balanced CDN mirror candidates for a file inside a public GitHub repo.
 * Uses round-robin across healthy CDN mirrors (raw.githubusercontent.com & jsDelivr)
 * so repeated reads distribute evenly across edge providers with automatic failover.
 */
export function getGitHubFileMirrors(
  username: string,
  repoName: string,
  filePath: string,
  branch = "main"
): string[] {
  const cleanPath = filePath.replace(/^\/+/, "");
  const encodedPath = cleanPath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  const candidates = [
    `https://raw.githubusercontent.com/${username}/${repoName}/${branch}/${encodedPath}`,
    `https://cdn.jsdelivr.net/gh/${username}/${repoName}@${branch}/${encodedPath}`,
  ];

  // Rotate primary mirror across requests while prioritizing healthy, lower-latency origins
  const startIdx = roundRobinCursor++ % candidates.length;
  const rotated = [...candidates.slice(startIdx), ...candidates.slice(0, startIdx)];

  return rotated.sort((a, b) => {
    const hostA = getMirrorHost(a);
    const hostB = getMirrorHost(b);
    const healthyA = isMirrorHealthy(hostA) ? 0 : 1;
    const healthyB = isMirrorHealthy(hostB) ? 0 : 1;
    if (healthyA !== healthyB) return healthyA - healthyB;

    const latA = mirrorHealthMap.get(hostA)?.avgLatencyMs ?? 300;
    const latB = mirrorHealthMap.get(hostB)?.avgLatencyMs ?? 300;
    // Only override round-robin order if latency difference is meaningful (>250ms)
    if (Math.abs(latA - latB) > 250) return latA - latB;
    return 0;
  });
}

export interface OriginFetchOptions {
  bypassCache?: boolean;
  revalidate?: number;
  tags?: string[];
  headers?: Record<string, string>;
  timeoutMs?: number;
}

/**
 * Fetch and parse a resource across ordered mirror URLs with:
 * - Singleflight request coalescing
 * - Per-origin timeout & health circuit-breaking
 * - Next.js tagged fetch caching
 * - Stale-while-error memory snapshot fallback
 */
export async function fetchFromOriginPool<T>(
  cacheKey: string,
  urls: string[],
  parse: (res: Response) => Promise<T | null>,
  options: OriginFetchOptions = {}
): Promise<T | null> {
  const {
    bypassCache = false,
    revalidate = DEFAULT_REVALIDATE_SECONDS,
    tags = [CACHE_TAGS.portfolio],
    headers,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = options;

  const runner = async (): Promise<T | null> => {
    const fetchCacheOpts: RequestInit & { next?: { revalidate?: number; tags?: string[] } } =
      bypassCache
        ? { cache: "no-store" }
        : { next: { revalidate, tags } };

    for (const url of urls) {
      const host = getMirrorHost(url);
      const started = Date.now();
      try {
        const res = await fetch(url, {
          ...fetchCacheOpts,
          headers,
          signal: AbortSignal.timeout(timeoutMs),
        });

        const latency = Date.now() - started;

        if (res.ok) {
          const parsed = await parse(res);
          if (parsed !== null) {
            recordMirrorSuccess(host, latency);
            if (!bypassCache) setSnapshot(cacheKey, parsed);
            return parsed;
          }
        } else if (res.status === 429 || res.status >= 500) {
          recordMirrorFailure(host);
        }
      } catch {
        recordMirrorFailure(host);
      }
    }

    // All mirrors failed — gracefully return last-known-good snapshot if available
    if (!bypassCache) {
      const stale = getFreshOrStaleSnapshot<T>(cacheKey);
      if (stale !== null) return stale;
    }

    return null;
  };

  // Bypass singleflight when explicitly asking for uncached admin reads
  if (bypassCache) {
    return runner();
  }

  const existing = inFlightMap.get(cacheKey);
  if (existing) {
    return (await existing) as T | null;
  }

  const promise = runner().finally(() => {
    inFlightMap.delete(cacheKey);
  });
  inFlightMap.set(cacheKey, promise);
  return promise;
}

/**
 * Execute async tasks with a strict concurrency cap to prevent burst rate-limiting.
 */
export async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  const workerCount = Math.max(1, Math.min(concurrency, items.length));

  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (true) {
        const current = nextIndex++;
        if (current >= items.length) break;
        results[current] = await worker(items[current], current);
      }
    })
  );

  return results;
}
