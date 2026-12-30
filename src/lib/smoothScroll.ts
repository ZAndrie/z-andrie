import type Lenis from "lenis";

/**
 * Shared handle to the single Lenis instance created by <SmoothScroll />.
 * Other components (BackToTop, nav, pinned sections) use scrollToTarget()
 * so they work whether or not Lenis is active (reduced motion, SSR, etc.).
 */
let instance: Lenis | null = null;
let scrollSpyLockUntil = 0;

export const HOME_SECTION_IDS = [
  "home",
  "works",
  "about",
  "skills",
  "expertise",
  "affiliates",
  "certificates",
  "stack",
  "blog",
  "contact",
] as const;

export function setLenis(next: Lenis | null) {
  instance = next;
}

export function getLenis() {
  return instance;
}

/**
 * Pause scroll-spy URL updates briefly during programmatic smooth jumps so the
 * address bar doesn't flash intermediate section hashes along the way.
 */
export function lockScrollSpy(durationMs = 950) {
  scrollSpyLockUntil = Date.now() + durationMs;
}

export function isScrollSpyLocked() {
  return Date.now() < scrollSpyLockUntil;
}

/**
 * Sync the browser URL hash cleanly with the active homepage section using
 * `replaceState` (avoids polluting Back history). Top hero (`home` / `null`)
 * always resolves to the clean canonical `/`.
 */
export function syncSectionHash(sectionId: string | null) {
  if (typeof window === "undefined") return;
  if (window.location.pathname !== "/") return;

  const targetUrl = !sectionId || sectionId === "home" ? "/" : `/#${sectionId}`;
  const currentUrl = `${window.location.pathname}${window.location.hash}`;
  if (currentUrl !== targetUrl) {
    try {
      window.history.replaceState(window.history.state, "", targetUrl);
    } catch {
      // Ignore browser rate-limit or sandbox SecurityError on replaceState
    }
  }
}

export function scrollToTarget(
  target: number | string | HTMLElement,
  options: { offset?: number; duration?: number; immediate?: boolean } = {}
) {
  if (instance) {
    const duration = options.immediate ? 0 : Math.min(options.duration ?? 0.45, 0.55);
    instance.scrollTo(target, {
      ...options,
      duration,
      easing: (t: number) => 1 - Math.pow(1 - t, 3),
      force: true,
    });
    return;
  }
  // Fallback: native scrolling
  if (typeof target === "number") {
    window.scrollTo({ top: target, behavior: options.immediate ? "auto" : "smooth" });
    return;
  }
  const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY + (options.offset ?? 0);
  window.scrollTo({ top, behavior: options.immediate ? "auto" : "smooth" });
}

/**
 * Smoothly jump to a homepage section and update the URL hash cleanly without
 * flickering through intermediate sections.
 */
export function jumpToSection(sectionId: string, duration = 0.45) {
  const cappedDuration = Math.min(duration, 0.5);
  lockScrollSpy(Math.round(cappedDuration * 1000) + 150);

  if (!sectionId || sectionId === "home") {
    scrollToTarget(0, { duration: cappedDuration });
    syncSectionHash(null);
    return;
  }

  const el = document.getElementById(sectionId);
  if (el) {
    scrollToTarget(el, { duration: cappedDuration });
    syncSectionHash(sectionId);
  }
}

/**
 * Keeps the viewport anchored inside a paginated section immediately after React
 * commits a page change (intended for `useLayoutEffect`). Prevents a shorter page
 * (e.g. Page 2 having 1 row vs Page 1 having 4 rows) from collapsing upward out of
 * view and dropping the reader into the next section below.
 */
export function anchorSectionOnPageChange(
  sectionEl: HTMLElement | null,
  sectionId?: string
) {
  if (!sectionEl || typeof window === "undefined") return;

  lockScrollSpy(550);
  instance?.resize();

  const rect = sectionEl.getBoundingClientRect();
  const sectionTop = rect.top + window.scrollY;
  const viewportHeight = window.innerHeight;

  const needsReanchor =
    rect.top < -8 ||
    rect.top > viewportHeight * 0.6 ||
    rect.bottom < Math.min(viewportHeight * 0.4, rect.height);

  if (needsReanchor) {
    const targetY = Math.max(0, Math.round(sectionTop));
    if (instance) {
      instance.scrollTo(targetY, { immediate: true, force: true });
    }
    window.scrollTo({ top: targetY, behavior: "auto" });
  }

  if (sectionId) {
    syncSectionHash(sectionId);
  }
}
