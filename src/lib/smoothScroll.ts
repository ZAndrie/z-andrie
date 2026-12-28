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
  "about",
  "works",
  "skills",
  "expertise",
  "affiliates",
  "certificates",
  "blog",
  "process",
  "contact",
] as const;

export const HOME_SECTION_LABELS: Record<string, string> = {
  home: "Home",
  about: "About",
  works: "Works",
  skills: "Services",
  expertise: "Experience",
  affiliates: "Affiliates",
  certificates: "Credentials",
  blog: "Devlogs",
  process: "Process",
  contact: "Contact",
};

export const ACTIVE_SECTION_EVENT = "zandrie:active-section";
let lastDispatchedSection = "home";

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

  const normalized = !sectionId || sectionId === "home" ? "home" : sectionId;
  const targetUrl = normalized === "home" ? "/" : `/#${normalized}`;
  const currentUrl = `${window.location.pathname}${window.location.hash}`;
  if (currentUrl !== targetUrl) {
    window.history.replaceState(null, "", targetUrl);
  }

  if (lastDispatchedSection !== normalized) {
    lastDispatchedSection = normalized;
    window.dispatchEvent(new CustomEvent<string>(ACTIVE_SECTION_EVENT, { detail: normalized }));
  }
}

export function scrollToTarget(
  target: number | string | HTMLElement,
  options: { offset?: number; duration?: number; immediate?: boolean } = {}
) {
  if (instance) {
    instance.scrollTo(target, { ...options, force: true });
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
export function jumpToSection(sectionId: string, duration = 0.75) {
  lockScrollSpy(Math.round(duration * 1000) + 200);

  if (!sectionId || sectionId === "home") {
    scrollToTarget(0, { duration });
    syncSectionHash(null);
    return;
  }

  const el = document.getElementById(sectionId);
  if (el) {
    scrollToTarget(el, { duration });
    syncSectionHash(sectionId);
  }
}
