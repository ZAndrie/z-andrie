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

export const DEFAULT_REVALIDATE_SECONDS = 60;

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
 * Build freshness-ordered origin candidates for a file inside a GitHub repo.
 * - When GITHUB_TOKEN is available, prefers authenticated api.github.com (raw) first
 *   so newly committed Admin edits propagate in < 1 second with zero CDN lag.
 * - Falls back automatically to raw.githubusercontent.com and then jsDelivr CDN
 *   only when the primary origin is unavailable or circuit-broken.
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

  const apiUrl = `https://api.github.com/repos/${username}/${repoName}/contents/${encodedPath}?ref=${encodeURIComponent(
    branch
  )}`;
  const rawUrl = `https://raw.githubusercontent.com/${username}/${repoName}/${branch}/${encodedPath}`;
  const cdnUrl = `https://cdn.jsdelivr.net/gh/${username}/${repoName}@${branch}/${encodedPath}`;

  const candidates = process.env.GITHUB_TOKEN
    ? [apiUrl, rawUrl, cdnUrl]
    : [rawUrl, apiUrl, cdnUrl];

  // Keep strict freshness priority while automatically demoting circuit-broken hosts
  return candidates.sort((a, b) => {
    const healthyA = isMirrorHealthy(getMirrorHost(a)) ? 0 : 1;
    const healthyB = isMirrorHealthy(getMirrorHost(b)) ? 0 : 1;
    return healthyA - healthyB;
  });
}

export interface OriginFetchOptions {
  bypassCache?: boolean;
  /**
   * Fetch live data on every request (`cache: "no-store"` + `Cache-Control: no-cache`)
   * so Admin writes appear on the portfolio with zero delay, while retaining
   * singleflight request coalescing and stale-while-error fallback resilience.
   */
  live?: boolean;
  revalidate?: number;
  tags?: string[];
  headers?: Record<string, string>;
  timeoutMs?: number;
}

/**
 * Fetch and parse a resource across ordered mirror URLs with:
 * - Singleflight request coalescing
 * - Per-origin timeout & health circuit-breaking
 * - Next.js tagged fetch caching (or zero-delay live reads)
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
    live = false,
    revalidate = DEFAULT_REVALIDATE_SECONDS,
    tags = [CACHE_TAGS.portfolio],
    headers,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = options;

  const isNoStore = bypassCache || live;

  const runner = async (): Promise<T | null> => {
    const fetchCacheOpts: RequestInit & { next?: { revalidate?: number; tags?: string[] } } =
      isNoStore
        ? { cache: "no-store" }
        : { next: { revalidate, tags } };

    for (const url of urls) {
      const host = getMirrorHost(url);
      const started = Date.now();
      const requestHeaders: Record<string, string> = { ...(headers || {}) };
      if (host === "api.github.com") {
        if (!requestHeaders.Accept && !requestHeaders.accept) {
          requestHeaders.Accept = "application/vnd.github.v3.raw";
        }
        if (!requestHeaders["User-Agent"]) {
          requestHeaders["User-Agent"] = "ZAndrie-Portfolio";
        }
        if (!requestHeaders.Authorization && process.env.GITHUB_TOKEN) {
          requestHeaders.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
        }
      } else {
        delete requestHeaders.Authorization;
        delete requestHeaders.authorization;
      }

      if (isNoStore && (host === "api.github.com" || host === "raw.githubusercontent.com")) {
        requestHeaders["Cache-Control"] = "no-cache";
        requestHeaders["Pragma"] = "no-cache";
      }

      try {
        const res = await fetch(url, {
          ...fetchCacheOpts,
          headers: Object.keys(requestHeaders).length > 0 ? requestHeaders : undefined,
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
        } else if (res.status === 403 || res.status === 429 || res.status >= 500) {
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
