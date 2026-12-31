"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

type CursorMode = "default" | "link" | "label" | "text" | "scrollbar";

/**
 * Monochrome Studio Arrow Pointer + Tucked Floating Pill Tag:
 * - Zero-lag custom architectural SVG arrow pointer with high-contrast monochrome stroke
 *   (crisp on dark obsidian, warm archival paper, portraits, and bright cards—no color inversion)
 * - Sleek floating monochrome pill tag (`LIVE ↗`, `REPO ↗`, `INSPECT ↗`, `FOCUS`, `READ ↗`)
 *   tucked cleanly beside the arrow tip only when hovering showcase cards/devlogs
 * - Subtle tactile tilt/press feedback on clickable controls
 * - Restores native OS cursors cleanly on inputs, selects, touch devices, and /admin
 * - Zero React re-renders during motion; rAF loop sleeps at 0% idle CPU
 */
export default function CustomCursor() {
  const pathname = usePathname();
  const pointerRef = useRef<HTMLDivElement>(null);
  const arrowSvgRef = useRef<SVGSVGElement>(null);
  const pillWrapRef = useRef<HTMLDivElement>(null);
  const pillTextRef = useRef<HTMLSpanElement>(null);

  const isDisabledRoute = pathname.startsWith("/admin") || pathname.startsWith("/login");

  useEffect(() => {
    const html = document.documentElement;

    if (isDisabledRoute) {
      html.removeAttribute("data-studio-cursor");
      return;
    }

    const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!isFinePointer || prefersReduced) {
      html.removeAttribute("data-studio-cursor");
      return;
    }

    const pointer = pointerRef.current;
    const arrowSvg = arrowSvgRef.current;
    const pillWrap = pillWrapRef.current;
    const pillText = pillTextRef.current;
    if (!pointer || !arrowSvg || !pillWrap || !pillText) return;

    let visible = false;
    let mouseX = -200;
    let mouseY = -200;
    let pillX = -200;
    let pillY = -200;

    let curPointerOpacity = 0;
    let tgtPointerOpacity = 1;
    let curPillOpacity = 0;
    let tgtPillOpacity = 0;

    let isPressed = false;
    let mode: CursorMode = "default";
    let currentLabel = "";

    let rafId: number | null = null;
    let idleFrames = 0;

    const wake = () => {
      idleFrames = 0;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const syncArrowStyle = () => {
      if (isPressed) {
        arrowSvg.style.transform = "scale(0.86) rotate(-2deg)";
      } else if (mode === "link" || mode === "label") {
        arrowSvg.style.transform = "scale(1.08) rotate(-4deg)";
      } else if (mode === "scrollbar") {
        arrowSvg.style.transform = "scale(0.92)";
      } else {
        arrowSvg.style.transform = "scale(1) rotate(0deg)";
      }
    };

    const applyMode = (nextMode: CursorMode, labelStr = "") => {
      if (mode === nextMode && currentLabel === labelStr) return;
      mode = nextMode;
      currentLabel = labelStr;

      if (labelStr) {
        pillText.textContent = labelStr;
      }

      switch (nextMode) {
        case "label":
          tgtPointerOpacity = 1;
          tgtPillOpacity = 1;
          break;
        case "text":
          tgtPointerOpacity = 0;
          tgtPillOpacity = 0;
          break;
        case "scrollbar":
          tgtPointerOpacity = 0.85;
          tgtPillOpacity = 0;
          break;
        case "link":
          tgtPointerOpacity = 1;
          tgtPillOpacity = 0;
          break;
        default:
          tgtPointerOpacity = 1;
          tgtPillOpacity = 0;
          break;
      }

      syncArrowStyle();
      wake();
    };

    const detectTarget = (target: HTMLElement | null) => {
      if (!target) {
        applyMode("default");
        return;
      }

      if (target.closest("input, textarea, select, [contenteditable='true']")) {
        applyMode("text");
        return;
      }

      if (target.closest("[role='scrollbar']")) {
        applyMode("scrollbar");
        return;
      }

      const cursorEl = target.closest<HTMLElement>("[data-cursor]");
      if (cursorEl) {
        const val = (cursorEl.getAttribute("data-cursor") || "").trim();
        if (val) {
          applyMode("label", val);
          return;
        }
      }

      if (target.closest("a, button, [role='button'], .cursor-pointer")) {
        applyMode("link");
        return;
      }

      applyMode("default");
    };

    const onMouseMove = (e: MouseEvent) => {
      const first = !visible;
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (first) {
        visible = true;
        pillX = mouseX;
        pillY = mouseY;
        html.setAttribute("data-studio-cursor", "true");
      }

      detectTarget(e.target as HTMLElement | null);
      wake();
    };

    const onMouseDown = () => {
      isPressed = true;
      syncArrowStyle();
      wake();
    };

    const onMouseUp = () => {
      isPressed = false;
      syncArrowStyle();
      wake();
    };

    const onMouseLeave = () => {
      visible = false;
      isPressed = false;
      pointer.style.opacity = "0";
      pillWrap.style.opacity = "0";
      syncArrowStyle();
      wake();
    };

    let scrollCheckQueued = false;
    const onScroll = () => {
      if (!visible || scrollCheckQueued) return;
      scrollCheckQueued = true;
      window.requestAnimationFrame(() => {
        scrollCheckQueued = false;
        if (!visible) return;
        const el = document.elementFromPoint(mouseX, mouseY) as HTMLElement | null;
        detectTarget(el);
      });
    };

    const tick = () => {
      // Smooth spring follow for the tucked floating pill tag
      const dx = mouseX - pillX;
      const dy = mouseY - pillY;
      pillX += dx * 0.24;
      pillY += dy * 0.24;

      const effPointerAlpha = visible ? tgtPointerOpacity : 0;
      const effPillAlpha = visible ? tgtPillOpacity : 0;

      curPointerOpacity += (effPointerAlpha - curPointerOpacity) * 0.3;
      curPillOpacity += (effPillAlpha - curPillOpacity) * 0.26;

      // Exact 0ms-lag custom arrow positioned right at the click tip
      pointer.style.opacity = curPointerOpacity.toFixed(3);
      pointer.style.transform = `translate3d(${mouseX.toFixed(1)}px, ${mouseY.toFixed(1)}px, 0)`;

      // Floating studio pill neatly tucked +16px right and +16px down from the arrow tip
      if (curPillOpacity > 0.015) {
        const pillScale = 0.92 + curPillOpacity * 0.08 * (isPressed ? 0.95 : 1);
        // Flip pill to the left side if pointer is near right viewport edge
        const flipLeft = pillX > window.innerWidth - 130;
        const offsetX = flipLeft ? -10 : 17;
        const shiftSelfX = flipLeft ? "-100%" : "0%";
        pillWrap.style.opacity = curPillOpacity.toFixed(3);
        pillWrap.style.transform = `translate3d(${(pillX + offsetX).toFixed(1)}px, ${(
          pillY + 17
        ).toFixed(1)}px, 0) translateX(${shiftSelfX}) scale(${pillScale.toFixed(3)})`;
      } else {
        pillWrap.style.opacity = "0";
      }

      const settled =
        Math.hypot(dx, dy) < 0.15 &&
        Math.abs(effPointerAlpha - curPointerOpacity) < 0.008 &&
        Math.abs(effPillAlpha - curPillOpacity) < 0.008;

      if (settled) {
        idleFrames += 1;
      } else {
        idleFrames = 0;
      }

      if (idleFrames > 6) {
        rafId = null;
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mousedown", onMouseDown, { passive: true });
    window.addEventListener("mouseup", onMouseUp, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave, { passive: true });
    window.addEventListener("blur", onMouseLeave, { passive: true });

    return () => {
      html.removeAttribute("data-studio-cursor");
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("blur", onMouseLeave);
    };
  }, [isDisabledRoute]);

  if (isDisabledRoute) {
    return null;
  }

  return (
    <>
      {/* Bespoke Sharp Monochrome Studio Arrow Pointer (0ms lag, hotspot at top-left tip) */}
      <div
        ref={pointerRef}
        aria-hidden="true"
        className="print:hidden pointer-events-none fixed top-0 left-0 z-[10000] hidden md:block opacity-0 will-change-transform"
        style={{ marginLeft: -2, marginTop: -2 }}
      >
        <svg
          ref={arrowSvgRef}
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="block origin-[3px_3px] transition-transform duration-150 ease-out"
          style={{
            filter: "drop-shadow(0 2px 5px rgba(0, 0, 0, 0.36))",
          }}
        >
          <path
            d="M3.2 2.4L19.6 10.7C20.4 11.1 20.25 12.28 19.38 12.5L12.65 14.15L9.95 20.45C9.58 21.3 8.35 21.22 8.1 20.32L2.35 3.65C2.08 2.86 2.48 2.04 3.2 2.4Z"
            fill="var(--inverse-bg)"
            stroke="var(--inverse-fg)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Floating Monochrome Studio Pill Tag (tucked beside pointer tip on showcase cards) */}
      <div
        ref={pillWrapRef}
        aria-hidden="true"
        className="print:hidden pointer-events-none fixed top-0 left-0 z-[9999] hidden md:flex items-center opacity-0 will-change-transform origin-top-left"
      >
        <span
          ref={pillTextRef}
          className="px-2.5 py-1 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] border border-[var(--inverse-fg)]/18 font-mono text-[9.5px] font-medium uppercase tracking-[0.14em] whitespace-nowrap leading-none shadow-[0_6px_18px_rgba(0,0,0,0.26)]"
        />
      </div>
    </>
  );
}
