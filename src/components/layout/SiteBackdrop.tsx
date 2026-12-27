"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";

/**
 * Persistent full-system monochrome nature backdrop (misty mountain ridge & forest).
 * 1:1 frame-locked GPU scroll parallax with generous vertical bleed (-top-[120px] -bottom-[120px])
 * so the image always stays 100% flush edge-to-edge at both y = 0 and maxScroll on every viewport.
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

    let rafId: number | null = null;

    const sync = () => {
      rafId = null;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      // ±70px travel stays strictly inside the 120px vertical bleed (zero top/bottom seam ever)
      const shiftY = (0.5 - progress) * 140;
      const scale = 1.02 + progress * 0.06;
      wrap.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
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
  }, [isDisabled, pathname]);

  if (isDisabled) return null;

  return (
    <div
      aria-hidden="true"
      className="site-backdrop print:hidden fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-[var(--bg)]"
    >
      <div
        ref={imgWrapRef}
        className="absolute inset-x-0 -top-[120px] -bottom-[120px] will-change-transform"
        style={{ transform: "translate3d(0, 70px, 0) scale(1.02)" }}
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
