"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { scrollToTarget } from "@/lib/smoothScroll";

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
      className="scroll-progress fixed top-0 left-0 w-full h-[2px] bg-[var(--fg)] z-[1100] will-change-transform origin-left pointer-events-none"
      style={{ transform: "scaleX(0)" }}
    />
  );
}

export function BackToTop() {
  const [show, setShow] = useState(false);
  const showRef = useRef(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => {
      const isPast = window.scrollY > 420;
      if (isPast !== showRef.current) {
        showRef.current = isPast;
        setShow(isPast);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (pathname.startsWith("/admin") || pathname.startsWith("/login")) {
    return null;
  }

  const scrollToTop = () => {
    scrollToTarget(0, { duration: 0.9 });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Scroll to top"
      className={`back-to-top fixed bottom-6 right-6 px-3.5 py-2 bg-[var(--bg)] text-[var(--fg)] border border-[var(--border-strong)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] font-mono text-[10px] tracking-[0.18em] uppercase cursor-pointer flex items-center gap-1.5 transition-all duration-300 z-[990] ${
        show ? "opacity-100 visible translate-y-0" : "opacity-0 invisible translate-y-3"
      }`}
    >
      <span>↑</span>
      <span className="hidden sm:inline">Top</span>
    </button>
  );
}
