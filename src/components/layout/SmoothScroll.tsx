"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  setLenis,
  getLenis,
  HOME_SECTION_IDS,
  isScrollSpyLocked,
  lockScrollSpy,
  syncSectionHash,
  scrollToTarget,
  jumpToSection,
} from "@/lib/smoothScroll";
import { PRELOADER_DONE_EVENT } from "@/lib/preloader";

gsap.registerPlugin(ScrollTrigger);

function isDocumentReload(): boolean {
  if (typeof performance === "undefined") return false;
  const entries = performance.getEntriesByType?.("navigation");
  const navEntry = entries?.[0] as PerformanceNavigationTiming | undefined;
  return navEntry?.type === "reload";
}

function getActiveHomeSection(): string {
  if (window.scrollY < 120) {
    return "home";
  }

  const presentSections: { id: string; top: number }[] = [];
  for (const id of HOME_SECTION_IDS) {
    const el = document.getElementById(id);
    if (el) {
      presentSections.push({
        id,
        top: el.getBoundingClientRect().top + window.scrollY,
      });
    }
  }

  if (presentSections.length === 0) return "home";

  // Near the bottom of the document (e.g., Contact / Footer), lock to the final section
  const nearBottom =
    window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 80;
  if (nearBottom) {
    return presentSections[presentSections.length - 1].id;
  }

  // Reading reference line ~35% down the viewport
  const refLine = window.scrollY + Math.min(window.innerHeight * 0.35, 320);
  let active = presentSections[0].id;
  for (const sec of presentSections) {
    if (sec.top <= refLine) {
      active = sec.id;
    } else {
      break;
    }
  }

  return active;
}

/**
 * Lenis smooth scrolling driven by GSAP's ticker, plus homepage scroll-spy
 * URL synchronization and clean reload-to-top hash handling.
 */
export default function SmoothScroll() {
  const pathname = usePathname();
  const hasHandledInitialLoad = useRef(false);
  const isDisabledRoute = pathname.startsWith("/admin") || pathname.startsWith("/login");

  // 1. Lenis smooth scroll engine (disabled on /admin, /login, and for prefers-reduced-motion users)
  useEffect(() => {
    if (isDisabledRoute) {
      setLenis(null);
      return;
    }

    if (typeof window !== "undefined" && "scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const lenis = new Lenis({
      duration: 0.65,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 1.05,
      touchMultiplier: 1.2,
      syncTouch: false,
      prevent: (node) => {
        if (!(node instanceof Element)) return false;
        if (
          node.closest(
            "textarea, input, select, [contenteditable='true'], .ql-editor, .ql-container, [data-lenis-prevent]"
          )
        ) {
          return true;
        }
        const style = window.getComputedStyle(node);
        const overflowY = style.overflowY;
        if (
          (overflowY === "auto" || overflowY === "scroll") &&
          node.scrollHeight > node.clientHeight + 1
        ) {
          return true;
        }
        return false;
      },
    });
    setLenis(lenis);

    const isPreloading =
      typeof document !== "undefined" &&
      document.documentElement.dataset.preloader === "loading";

    if (isPreloading) {
      lenis.stop();
      window.scrollTo(0, 0);
      lenis.scrollTo(0, { immediate: true, force: true });
    }

    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const onVisibility = () => {
      const stillPreloading =
        typeof document !== "undefined" &&
        document.documentElement.dataset.preloader === "loading";

      if (document.hidden || stillPreloading) lenis.stop();
      else lenis.start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const onPreloaderDone = () => {
      lenis.start();
      if (window.location.pathname === "/") {
        const hash = window.location.hash.replace(/^#/, "");
        if (hash && hash !== "home") {
          const target = document.getElementById(hash);
          if (target) {
            lockScrollSpy(900);
            lenis.scrollTo(target, { duration: 0.7, force: true });
            ScrollTrigger.refresh();
            return;
          }
        }
        window.scrollTo(0, 0);
        lenis.scrollTo(0, { immediate: true, force: true });
        syncSectionHash(null);
      }
      ScrollTrigger.refresh();
    };
    window.addEventListener(PRELOADER_DONE_EVENT, onPreloaderDone);

    const onResize = () => {
      ScrollTrigger.refresh();
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener(PRELOADER_DONE_EVENT, onPreloaderDone);
      document.removeEventListener("visibilitychange", onVisibility);
      gsap.ticker.remove(tick);
      lenis.off("scroll", ScrollTrigger.update);
      lenis.destroy();
      setLenis(null);
    };
  }, [isDisabledRoute]);

  // 2. Route-change, reload reset, and deep-link scroll alignment
  useEffect(() => {
    const isInitial = !hasHandledInitialLoad.current;
    hasHandledInitialLoad.current = true;

    const lenis = getLenis();
    const isPreloading =
      typeof document !== "undefined" &&
      document.documentElement.dataset.preloader === "loading";

    if (pathname !== "/") {
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo(0, 0);
      ScrollTrigger.refresh();
      return;
    }

    const rawHash = window.location.hash.replace(/^#/, "");

    // On an explicit browser reload on `/`, always reset cleanly to Hero (`/`)
    if (isInitial && isDocumentReload()) {
      lockScrollSpy(600);
      syncSectionHash(null);
      window.scrollTo(0, 0);
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
      window.requestAnimationFrame(() => {
        window.scrollTo(0, 0);
        getLenis()?.scrollTo(0, { immediate: true, force: true });
        syncSectionHash(null);
      });
      ScrollTrigger.refresh();
      return;
    }

    // Fresh deep link (e.g., `/#contact` from `/resume` or a shared URL)
    if (rawHash && rawHash !== "home") {
      if (!isPreloading) {
        const target = document.getElementById(rawHash);
        if (target) {
          lockScrollSpy(900);
          window.requestAnimationFrame(() => {
            scrollToTarget(target, { immediate: isInitial, duration: isInitial ? 0 : 0.7 });
            ScrollTrigger.refresh();
          });
          return;
        }
        // Unknown hash -> normalize cleanly to `/`
        syncSectionHash(null);
      }
      return;
    }

    // Standard root `/` or `/#home` -> normalize to clean `/` at top
    syncSectionHash(null);
    window.scrollTo(0, 0);
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    ScrollTrigger.refresh();
  }, [pathname]);

  // 3. Live scroll-spy URL hash sync on `/` (updates URL as user scrolls sections)
  useEffect(() => {
    if (pathname !== "/") return;

    let rafId: number | null = null;

    const syncFromScroll = () => {
      rafId = null;
      if (isScrollSpyLocked()) return;
      if (document.documentElement.dataset.preloader === "loading") return;

      const activeId = getActiveHomeSection();
      syncSectionHash(activeId === "home" ? null : activeId);
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(syncFromScroll);
    };

    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (!hash || hash === "home") {
        jumpToSection("home", 0.7);
      } else if (document.getElementById(hash)) {
        jumpToSection(hash, 0.7);
      } else {
        syncSectionHash(null);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onHashChange);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [pathname]);

  return null;
}
