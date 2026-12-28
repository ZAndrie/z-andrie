"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  scrollToTarget,
  jumpToSection,
  HOME_SECTION_IDS,
  HOME_SECTION_LABELS,
  ACTIVE_SECTION_EVENT,
} from "@/lib/smoothScroll";

export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);
  const maxScrollRef = useRef(1);
  const pathname = usePathname();

  useEffect(() => {
    const updateMax = () => {
      if (typeof window !== "undefined") {
        maxScrollRef.current = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
      }
    };
    updateMax();

    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (barRef.current) {
            const frac = Math.max(0, Math.min(1, window.scrollY / (maxScrollRef.current || 1)));
            barRef.current.style.transform = `scaleX(${frac})`;
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", updateMax, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", updateMax);
    };
  }, [pathname]);

  if (pathname.startsWith("/admin") || pathname.startsWith("/login")) {
    return null;
  }

  return (
    <div
      ref={barRef}
      className="print:hidden fixed top-0 left-0 w-full h-[2px] bg-[var(--fg)] z-[1100] will-change-transform origin-left pointer-events-none opacity-80"
      style={{ transform: "scaleX(0)" }}
    />
  );
}

const RING_RADIUS = 20.5;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function BackToTop() {
  const [show, setShow] = useState(false);
  const showRef = useRef(false);
  const arcRef = useRef<SVGCircleElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    let rafId: number | null = null;

    const sync = () => {
      rafId = null;
      const isPast = window.scrollY > 560;
      if (isPast !== showRef.current) {
        showRef.current = isPast;
        setShow(isPast);
      }

      if (arcRef.current) {
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
        arcRef.current.style.strokeDashoffset = String(
          RING_CIRCUMFERENCE * (1 - progress)
        );
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(sync);
      }
    };

    sync();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  if (pathname.startsWith("/admin") || pathname.startsWith("/login")) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() =>
        pathname === "/" ? jumpToSection("home", 0.9) : scrollToTarget(0, { duration: 0.9 })
      }
      aria-label="Back to top"
      className={`group print:hidden fixed bottom-6 right-6 w-11 h-11 rounded-full bg-[var(--bg)]/90 backdrop-blur-sm text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] text-sm cursor-pointer flex items-center justify-center transition-all duration-300 z-[980] ${
        show ? "opacity-100 visible translate-y-0" : "opacity-0 invisible translate-y-3"
      }`}
    >
      {/* Precision Hairline Scroll-Progress Ring */}
      <svg
        aria-hidden="true"
        viewBox="0 0 44 44"
        className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
      >
        <circle
          cx="22"
          cy="22"
          r={RING_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />
        <circle
          ref={arcRef}
          cx="22"
          cy="22"
          r={RING_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={RING_CIRCUMFERENCE}
        />
      </svg>
      <span className="relative z-10 leading-none transition-transform duration-300 group-hover:-translate-y-0.5">
        ↑
      </span>
    </button>
  );
}

/**
 * Quiet vertical architectural section index pinned to the bottom-left margin on wide desktop screens.
 * Syncs live with SmoothScroll's URL scroll-spy and uses difference blending so it stays legible
 * over both light misty sections and the dark inverted Contact / Footer region.
 */
export function SectionIndex() {
  const pathname = usePathname();
  const [activeId, setActiveId] = useState<string>("home");
  const [presentIds, setPresentIds] = useState<string[]>([...HOME_SECTION_IDS]);

  useEffect(() => {
    if (pathname !== "/") return;

    const refreshPresent = () => {
      const found = HOME_SECTION_IDS.filter((id) => Boolean(document.getElementById(id)));
      if (found.length > 0) {
        setPresentIds(found);
      }
    };

    refreshPresent();
    const initialHash = window.location.hash.replace(/^#/, "");
    if (initialHash && HOME_SECTION_LABELS[initialHash]) {
      setActiveId(initialHash);
    } else {
      setActiveId("home");
    }

    const onSectionChange = (e: Event) => {
      const next = (e as CustomEvent<string>).detail;
      if (next && HOME_SECTION_LABELS[next]) {
        setActiveId(next);
      }
    };

    window.addEventListener(ACTIVE_SECTION_EVENT, onSectionChange);
    return () => {
      window.removeEventListener(ACTIVE_SECTION_EVENT, onSectionChange);
    };
  }, [pathname]);

  if (pathname !== "/") {
    return null;
  }

  const idx = Math.max(0, presentIds.indexOf(activeId));
  const currentNum = String(idx + 1).padStart(2, "0");
  const totalNum = String(presentIds.length).padStart(2, "0");
  const label = HOME_SECTION_LABELS[activeId] || "Home";

  return (
    <aside
      aria-live="polite"
      aria-label={`Current section: ${label}`}
      className="print:hidden pointer-events-none select-none fixed bottom-12 left-3.5 z-[950] hidden xl:flex items-center mix-blend-difference text-white/90"
    >
      <div
        className="flex items-center gap-2.5 font-mono text-[10.5px] uppercase tracking-[0.18em] leading-none"
        style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
      >
        <span className="tabular-nums text-white font-medium">
          {currentNum} / {totalNum}
        </span>
        <span aria-hidden="true" className="w-px h-5 bg-white/55 inline-block" />
        <span className="font-display italic normal-case tracking-[0.04em] text-[13px] text-white">
          {label}
        </span>
      </div>
    </aside>
  );
}
