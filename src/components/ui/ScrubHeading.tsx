"use client";

import { useEffect, useRef } from "react";

/**
 * Scroll-scrubbed outline-to-fill studio display heading (`generosomm.dev` inspired).
 * Renders a crisp hairline stroked outline underneath a solid copy whose horizontal
 * clip-path progresses smoothly from 0% to 100% as the heading enters the reading zone.
 */
export default function ScrubHeading({
  text,
  as = "h2",
  className = "",
}: {
  text: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--fill", "1");
      return;
    }

    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      // Starts filling as heading enters bottom 92% of screen, finishes by 42% from top
      const start = vh * 0.92;
      const end = vh * 0.42;
      const progress = Math.max(0, Math.min(1, (start - rect.top) / Math.max(1, start - end)));
      el.style.setProperty("--fill", progress.toFixed(3));
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const Tag = as;
  return (
    <Tag
      ref={ref}
      data-text={text}
      style={{ ["--fill" as string]: "1" }}
      className={`studio-fill-heading font-display uppercase tracking-[-0.02em] leading-[1.02] ${className}`}
    >
      {text}
    </Tag>
  );
}
