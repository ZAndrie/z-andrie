/**
 * Lightweight, client-safe URL and HTML escaping helpers.
 */

export function toSafeExternalUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export function toSafeImageUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Permit safe root-relative local assets (e.g. "/download/Landing.jpg"), never protocol-relative "//..."
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  return toSafeExternalUrl(trimmed);
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const CODE_REPO_HOSTS = new Set([
  "github.com",
  "www.github.com",
  "gitlab.com",
  "www.gitlab.com",
  "bitbucket.org",
  "www.bitbucket.org",
]);

/**
 * Returns a sanitized deployed website URL when `projectUrl` points to a live
 * hosted application rather than a source-code repository page.
 */
export function getDeployedSiteUrl(
  projectUrl?: string | null,
  githubUrl?: string | null
): string | null {
  const safe = toSafeExternalUrl(projectUrl);
  if (!safe) return null;

  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase();
    if (CODE_REPO_HOSTS.has(host)) return null;
    if (host === "localhost" || host === "127.0.0.1" || host === "::1") return null;

    if (githubUrl) {
      const safeGh = toSafeExternalUrl(githubUrl);
      if (
        safeGh &&
        safeGh.replace(/\/+$/, "").toLowerCase() === safe.replace(/\/+$/, "").toLowerCase()
      ) {
        return null;
      }
    }

    return safe;
  } catch {
    return null;
  }
}

export function getDisplayHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return url;
  }
}

/**
 * High-resolution live website screenshot via WordPress mShots CDN.
 * Works reliably across deployed SPAs and sites protected by X-Frame-Options: DENY.
 */
export function buildLiveSitePreviewUrl(siteUrl: string, height = 880): string {
  return `https://s.wordpress.com/mshots/v1/${encodeURIComponent(siteUrl)}?w=1280&h=${height}`;
}
