"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";

/**
 * Persistent full-system monochrome nature backdrop (misty mountain ridge & forest).
 * Subtle GPU-composited scroll parallax across the whole portfolio,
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

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
        // Graceful atmospheric drift + slow breathing scale as visitor scrolls down the portfolio
        const shiftY = (0.5 - progress) * 84;
        const scale = 1.07 + progress * 0.06;
        wrap.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        ticking = false;
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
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
        style={{ transform: "translate3d(0, 42px, 0) scale(1.07)" }}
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

      {/* Gentle readability veil preserving concrete edges & diagonal sunlight beams */}
      <div className="site-backdrop-veil absolute inset-0 transition-colors duration-500" />
    </div>
  );
}
