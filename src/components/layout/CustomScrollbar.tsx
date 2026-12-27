"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { scrollToTarget } from "@/lib/smoothScroll";

/**
 * Architectural Monochrome Editorial Scrollbar (Desktop Fine-Pointer Public Pages):
 * - Replaces the default browser scrollbar gutter with a full-bleed hairline rail
 *   capped by editorial registration ticks and a sleek widening monochrome ink thumb.
 * - Uses `mix-blend-difference` so it stays crisp across Light paper, misty mountains,
 *   Dark charcoal, and the inverted dark Footer.
 * - Zero React re-renders during scroll; supports both direct thumb dragging and smooth
 *   track-click jumps via Lenis (`scrollToTarget`).
 */
export default function CustomScrollbar() {
  const pathname = usePathname();
  const isDisabledRoute = pathname.startsWith("/admin") || pathname.startsWith("/login");

  const railRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  const [isEnabled, setIsEnabled] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const isScrollingRef = useRef(false);

  const metricsRef = useRef({
    trackHeight: 1,
    thumbHeight: 40,
    maxScroll: 1,
    maxTravel: 1,
  });

  const dragRef = useRef({
    active: false,
    startY: 0,
    startScrollY: 0,
  });

  // Keep `data-custom-scrollbar` and `isEnabled` synced across route & viewport changes
  useEffect(() => {
    const root = document.documentElement;
    if (isDisabledRoute) {
      delete root.dataset.customScrollbar;
      setIsEnabled(false);
      return;
    }

    const mq = window.matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine)");
    const syncEnabled = () => {
      const enabled = mq.matches;
      setIsEnabled(enabled);
      if (enabled) {
        root.dataset.customScrollbar = "true";
      } else {
        delete root.dataset.customScrollbar;
      }
    };

    syncEnabled();
    mq.addEventListener("change", syncEnabled);
    return () => {
      mq.removeEventListener("change", syncEnabled);
    };
  }, [isDisabledRoute]);

  useEffect(() => {
    if (isDisabledRoute || !isEnabled) return;

    let rafId: number | null = null;
    let scrollIdleTimer: ReturnType<typeof setTimeout> | null = null;

    const updateGeometry = () => {
      const rail = railRef.current;
      const track = trackRef.current;
      const thumb = thumbRef.current;
      if (!rail || !track || !thumb) return;

      const docEl = document.documentElement;
      const viewHeight = window.innerHeight;
      const scrollHeight = Math.max(docEl.scrollHeight, document.body.scrollHeight);
      const maxScroll = Math.max(0, scrollHeight - viewHeight);

      if (maxScroll <= 4) {
        rail.style.opacity = "0";
        rail.style.pointerEvents = "none";
        return;
      }

      rail.style.opacity = "1";
      rail.style.pointerEvents = "auto";

      const trackHeight = Math.max(1, track.clientHeight);
      const rawThumb = (viewHeight / scrollHeight) * trackHeight;
      const thumbHeight = Math.max(36, Math.min(trackHeight * 0.48, rawThumb));
      const maxTravel = Math.max(1, trackHeight - thumbHeight);

      const scrollY = Math.max(0, Math.min(maxScroll, window.scrollY));
      const progress = scrollY / maxScroll;
      const thumbTop = progress * maxTravel;

      metricsRef.current = {
        trackHeight,
        thumbHeight,
        maxScroll,
        maxTravel,
      };

      thumb.style.height = `${thumbHeight.toFixed(1)}px`;
      thumb.style.transform = `translate3d(0, ${thumbTop.toFixed(2)}px, 0)`;
      rail.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        updateGeometry();
      });
    };

    const onScroll = () => {
      scheduleUpdate();
      if (!isScrollingRef.current) {
        isScrollingRef.current = true;
        setIsScrolling(true);
      }
      if (scrollIdleTimer) clearTimeout(scrollIdleTimer);
      scrollIdleTimer = setTimeout(() => {
        isScrollingRef.current = false;
        setIsScrolling(false);
      }, 650);
    };

    // Initial sync + delayed sync after fonts/layout settle
    updateGeometry();
    const settleTimer = setTimeout(updateGeometry, 250);

    const resizeObserver = new ResizeObserver(scheduleUpdate);
    resizeObserver.observe(document.documentElement);
    resizeObserver.observe(document.body);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (scrollIdleTimer) clearTimeout(scrollIdleTimer);
      clearTimeout(settleTimer);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", scheduleUpdate);
      document.body.style.userSelect = "";
    };
  }, [isDisabledRoute, isEnabled, pathname]);

  if (isDisabledRoute || !isEnabled) {
    return null;
  }

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;

    e.preventDefault();
    const rect = track.getBoundingClientRect();
    const { thumbHeight, maxScroll, maxTravel } = metricsRef.current;
    const clickY = e.clientY - rect.top;
    const ratio = Math.max(0, Math.min(1, (clickY - thumbHeight / 2) / maxTravel));
    scrollToTarget(ratio * maxScroll, { duration: 0.65 });
  };

  const handleThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startY: e.clientY,
      startScrollY: window.scrollY,
    };
    setIsDragging(true);
    document.body.style.userSelect = "none";
  };

  const handleThumbPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const { maxScroll, maxTravel } = metricsRef.current;
    const deltaY = e.clientY - dragRef.current.startY;
    const nextScroll = Math.max(
      0,
      Math.min(maxScroll, dragRef.current.startScrollY + (deltaY / maxTravel) * maxScroll)
    );
    scrollToTarget(nextScroll, { immediate: true });
  };

  const handleThumbPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
    document.body.style.userSelect = "";
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Pointer capture may already be released
    }
  };

  return (
    <div
      ref={railRef}
      role="scrollbar"
      aria-label="Page scroll position"
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      onPointerDown={handleTrackPointerDown}
      className={`group/rail print:hidden fixed top-24 bottom-24 right-2.5 z-[960] w-5 hidden md:flex flex-col items-center select-none mix-blend-difference transition-opacity duration-300 ${
        isDragging ? "cursor-grabbing" : "cursor-pointer"
      }`}
      style={{ opacity: 0, pointerEvents: "none" }}
    >
      {/* Top architectural registration tick */}
      <span
        aria-hidden="true"
        className={`w-[5px] h-px shrink-0 transition-colors duration-200 ${
          isDragging
            ? "bg-white/65"
            : "bg-white/30 group-hover/rail:bg-white/55"
        }`}
      />

      {/* Hairline vertical channel + draggable ink thumb */}
      <div
        ref={trackRef}
        className="relative flex-1 w-full my-1.5 flex justify-center"
      >
        {/* Center 1px editorial hairline */}
        <div
          aria-hidden="true"
          className={`w-px h-full transition-colors duration-200 ${
            isDragging
              ? "bg-white/40"
              : "bg-white/20 group-hover/rail:bg-white/38"
          }`}
        />

        {/* Proportional Monochrome Ink Thumb (generous 20px hit wrapper around slim ink bar) */}
        <div
          ref={thumbRef}
          onPointerDown={handleThumbPointerDown}
          onPointerMove={handleThumbPointerMove}
          onPointerUp={handleThumbPointerEnd}
          onPointerCancel={handleThumbPointerEnd}
          className={`absolute top-0 left-0 right-0 flex justify-center will-change-transform ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
          style={{ height: 40, transform: "translate3d(0, 0, 0)" }}
        >
          <span
            aria-hidden="true"
            className={`block h-full rounded-full transition-[width,background-color] duration-200 ${
              isDragging
                ? "w-[5px] bg-white"
                : isScrolling
                ? "w-[3px] bg-white group-hover/rail:w-[5px]"
                : "w-[3px] bg-white/80 group-hover/rail:w-[5px] group-hover/rail:bg-white"
            }`}
          />
        </div>
      </div>

      {/* Bottom architectural registration tick */}
      <span
        aria-hidden="true"
        className={`w-[5px] h-px shrink-0 transition-colors duration-200 ${
          isDragging
            ? "bg-white/65"
            : "bg-white/30 group-hover/rail:bg-white/55"
        }`}
      />
    </div>
  );
}
