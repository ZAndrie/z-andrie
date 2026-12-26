"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

/**
 * Quiet translucent circle cursor dot (subtle, non-intrusive, disabled on touch devices).
 */
export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const dot = dotRef.current;
    if (!dot) return;

    const xTo = gsap.quickTo(dot, "x", { duration: 0.16, ease: "power2.out" });
    const yTo = gsap.quickTo(dot, "y", { duration: 0.16, ease: "power2.out" });

    const onMove = (e: MouseEvent) => {
      xTo(e.clientX);
      yTo(e.clientY);
      gsap.to(dot, { opacity: 1, duration: 0.2, overwrite: "auto" });
    };

    const onOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest("a, button, [role='button'], input, textarea");
      gsap.to(dot, {
        scale: interactive ? 1.85 : 1,
        duration: 0.25,
        ease: "power2.out",
      });
    };

    const onLeave = () => {
      gsap.to(dot, { opacity: 0, duration: 0.25 });
    };

    // Subtle global magnetic pull on [data-magnetic] pills
    const onMagneticMove = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-magnetic]");
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      gsap.to(el, { x: dx * 0.22, y: dy * 0.22, duration: 0.35, ease: "power2.out", overwrite: "auto" });
    };

    const onMagneticOut = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-magnetic]");
      if (!el) return;
      gsap.to(el, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1, 0.5)", overwrite: "auto" });
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseover", onOver, { passive: true });
    window.addEventListener("mousemove", onMagneticMove, { passive: true });
    document.addEventListener("mouseout", onMagneticOut, { passive: true });
    document.addEventListener("mouseleave", onLeave, { passive: true });

    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseover", onOver);
      window.removeEventListener("mousemove", onMagneticMove);
      document.removeEventListener("mouseout", onMagneticOut);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={dotRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[9999] -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[var(--muted)]/40 opacity-0 will-change-transform hidden md:block"
      style={{ transformOrigin: "center center" }}
    />
  );
}
