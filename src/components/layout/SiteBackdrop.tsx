"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";

/**
 * Persistent full-system monochrome nature backdrop (misty mountain ridge & forest).
 * Smooth damped scroll parallax + slow atmospheric scale breathing across the portfolio,
 * adapting between airy morning mist (Light mode) and nocturnal moonlit mountains (Dark mode).
 */
export default function SiteBackdrop() {
  const pathname = usePathname();
  const imgWrapRef = useRef<HTMLDivElement>(null);

  const isDisabled = pathname.startsWith("/admin");

  useEffect(() => {
    if (isDisabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const wrap = imgWrapRef.current;
    if (!wrap) return;

    let targetProgress = 0;
    let currentProgress = 0;
    let rafId: number | null = null;

    const getScrollProgress = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      return Math.max(0, Math.min(1, window.scrollY / maxScroll));
    };

    const render = (p: number) => {
      const shiftY = (0.5 - p) * 140;
      const scale = 1.09 + p * 0.09;
      wrap.style.transform = `translate3d(0, ${shiftY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    };

    const tick = () => {
      const diff = targetProgress - currentProgress;
      currentProgress += diff * 0.1;
      render(currentProgress);

      if (Math.abs(diff) > 0.0004) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentProgress = targetProgress;
        render(currentProgress);
        rafId = null;
      }
    };

    const onScroll = () => {
      targetProgress = getScrollProgress();
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    // Sync initial frame without jump
    targetProgress = getScrollProgress();
    currentProgress = targetProgress;
    render(currentProgress);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isDisabled, pathname]);

  if (isDisabled) return null;

  return (
    <div
      aria-hidden="true"
      className="site-backdrop print:hidden fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-[var(--bg)]"
    >
      <div
        ref={imgWrapRef}
        className="absolute inset-0 will-change-transform"
        style={{ transform: "translate3d(0, 70px, 0) scale(1.09)" }}
      >
        <Image
          src="/bg-nature.jpg"
          alt=""
          fill
          priority
          quality={85}
          sizes="100vw"
          className="site-backdrop-img object-cover object-center transition-[filter,opacity] duration-500"
        />
      </div>

      {/* Gentle readability veil preserving atmospheric contrast */}
      <div className="site-backdrop-veil absolute inset-0 transition-colors duration-500" />
    </div>
  );
}
