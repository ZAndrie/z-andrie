"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

type CursorMode = "default" | "link" | "label" | "lens" | "text" | "scrollbar";

/**
 * Studio Viewfinder / Optical Reticle Custom Cursor:
 * Built specifically for Z Andrie's monochrome studio & camera-portrait identity:
 * - Zero-lag precision optical reticle center (+ micro crosshair) for 1:1 click accuracy
 * - Spring-lagged 4-corner camera autofocus brackets (`⌜ ⌝ ⌞ ⌟`) in `mix-blend-difference`
 *   that tighten & lock cleanly over links/buttons, expand into a circular optical lens over
 *   the Hero display lockup, and frame crisp JetBrains Mono HUD labels (`LIVE ↗`, `INSPECT ↗`,
 *   `FOCUS`, `READ ↗`) over carousel cards, certificates, and devlogs
 * - Crisp mechanical shutter-snap ring on click
 * - Restores native OS cursor automatically on inputs, selects, touch devices, and /admin
 * - Zero React re-renders during pointer motion; rAF loop auto-sleeps at 0% idle CPU
 */
export default function CustomCursor() {
  const pathname = usePathname();
  const reticleRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const crossRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const shutterRef = useRef<HTMLDivElement>(null);
  const badgeWrapRef = useRef<HTMLDivElement>(null);
  const badgeTextRef = useRef<HTMLSpanElement>(null);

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

    const reticle = reticleRef.current;
    const dot = dotRef.current;
    const cross = crossRef.current;
    const frame = frameRef.current;
    const lens = lensRef.current;
    const shutter = shutterRef.current;
    const badgeWrap = badgeWrapRef.current;
    const badgeText = badgeTextRef.current;
    if (!reticle || !dot || !cross || !frame || !lens || !shutter || !badgeWrap || !badgeText) {
      return;
    }

    let visible = false;
    let mouseX = -200;
    let mouseY = -200;
    let frameX = -200;
    let frameY = -200;

    let curW = 30;
    let curH = 30;
    let tgtW = 30;
    let tgtH = 30;

    let curFrameOpacity = 0;
    let tgtFrameOpacity = 0.72;
    let curReticleOpacity = 0;
    let tgtReticleOpacity = 1;
    let curLensScale = 0;
    let tgtLensScale = 0;
    let curBadgeOpacity = 0;
    let tgtBadgeOpacity = 0;

    let isPressed = false;
    let mode: CursorMode = "default";
    let currentLabel = "";

    // Mechanical shutter ring pulse state
    let shutterActive = false;
    let shutterX = -200;
    let shutterY = -200;
    let shutterProgress = 1;

    let rafId: number | null = null;
    let idleFrames = 0;

    const wake = () => {
      idleFrames = 0;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const applyMode = (nextMode: CursorMode, labelStr = "") => {
      if (mode === nextMode && currentLabel === labelStr) return;
      mode = nextMode;
      currentLabel = labelStr;

      if (labelStr) {
        badgeText.textContent = labelStr;
      }

      switch (nextMode) {
        case "label": {
          // Estimate clean horizontal viewfinder width from label length
          const estW = Math.max(88, Math.min(138, labelStr.length * 8.5 + 34));
          tgtW = estW + 14;
          tgtH = 44;
          tgtFrameOpacity = 0.9;
          tgtReticleOpacity = 0;
          tgtLensScale = 0;
          tgtBadgeOpacity = 1;
          dot.style.transform = "scale(0.5)";
          cross.style.opacity = "0";
          break;
        }
        case "lens":
          tgtW = 82;
          tgtH = 82;
          tgtFrameOpacity = 0.75;
          tgtReticleOpacity = 0.65;
          tgtLensScale = 1;
          tgtBadgeOpacity = 0;
          dot.style.transform = "scale(0.8)";
          cross.style.opacity = "0.7";
          break;
        case "link":
          tgtW = 40;
          tgtH = 40;
          tgtFrameOpacity = 0.96;
          tgtReticleOpacity = 1;
          tgtLensScale = 0;
          tgtBadgeOpacity = 0;
          dot.style.transform = "scale(1.35)";
          cross.style.opacity = "0.95";
          break;
        case "scrollbar":
          tgtW = 20;
          tgtH = 20;
          tgtFrameOpacity = 0.45;
          tgtReticleOpacity = 0.85;
          tgtLensScale = 0;
          tgtBadgeOpacity = 0;
          dot.style.transform = "scale(0.9)";
          cross.style.opacity = "0";
          break;
        case "text":
          tgtW = 24;
          tgtH = 24;
          tgtFrameOpacity = 0;
          tgtReticleOpacity = 0;
          tgtLensScale = 0;
          tgtBadgeOpacity = 0;
          break;
        default:
          tgtW = 30;
          tgtH = 30;
          tgtFrameOpacity = 0.68;
          tgtReticleOpacity = 1;
          tgtLensScale = 0;
          tgtBadgeOpacity = 0;
          dot.style.transform = "scale(1)";
          cross.style.opacity = "0.58";
          break;
      }

      wake();
    };

    const detectTarget = (target: HTMLElement | null) => {
      if (!target) {
        applyMode("default");
        return;
      }

      // Restore native cursor cleanly on text inputs, textareas, and selects
      if (target.closest("input, textarea, select, [contenteditable='true']")) {
        applyMode("text");
        return;
      }

      if (target.closest("[role='scrollbar']")) {
        applyMode("scrollbar");
        return;
      }

      // Explicit semantic studio cursor hooks (`data-cursor="LIVE ↗"`, `"INSPECT ↗"`, `"lens"`, etc.)
      const cursorEl = target.closest<HTMLElement>("[data-cursor]");
      if (cursorEl) {
        const val = (cursorEl.getAttribute("data-cursor") || "").trim();
        if (val.toLowerCase() === "lens") {
          applyMode("lens");
          return;
        }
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
        frameX = mouseX;
        frameY = mouseY;
        html.setAttribute("data-studio-cursor", "true");
      }

      detectTarget(e.target as HTMLElement | null);
      wake();
    };

    const onMouseDown = (e: MouseEvent) => {
      isPressed = true;
      if (mode !== "text") {
        shutterActive = true;
        shutterX = e.clientX;
        shutterY = e.clientY;
        shutterProgress = 0;
      }
      wake();
    };

    const onMouseUp = () => {
      isPressed = false;
      wake();
    };

    const onMouseLeave = () => {
      visible = false;
      isPressed = false;
      reticle.style.opacity = "0";
      frame.style.opacity = "0";
      lens.style.opacity = "0";
      badgeWrap.style.opacity = "0";
      wake();
    };

    const onWindowBlur = () => {
      onMouseLeave();
    };

    const tick = () => {
      // Zero-lag exact pointer position for precision center reticle & badge
      const dx = mouseX - frameX;
      const dy = mouseY - frameY;
      frameX += dx * 0.2;
      frameY += dy * 0.2;

      const pressFactor = isPressed ? 0.84 : 1;
      const effW = tgtW * pressFactor;
      const effH = tgtH * pressFactor;

      curW += (effW - curW) * 0.22;
      curH += (effH - curH) * 0.22;

      const effFrameAlpha = visible ? tgtFrameOpacity : 0;
      const effReticleAlpha = visible ? tgtReticleOpacity : 0;
      const effLensScale = visible ? tgtLensScale * (isPressed ? 0.88 : 1) : 0;
      const effBadgeAlpha = visible ? tgtBadgeOpacity : 0;

      curFrameOpacity += (effFrameAlpha - curFrameOpacity) * 0.22;
      curReticleOpacity += (effReticleAlpha - curReticleOpacity) * 0.25;
      curLensScale += (effLensScale - curLensScale) * 0.2;
      curBadgeOpacity += (effBadgeAlpha - curBadgeOpacity) * 0.24;

      // Exact center precision reticle (0ms lag)
      reticle.style.opacity = curReticleOpacity.toFixed(3);
      reticle.style.transform = `translate3d(${mouseX.toFixed(1)}px, ${mouseY.toFixed(
        1
      )}px, 0) translate(-50%, -50%) scale(${isPressed ? "0.78" : "1"})`;

      // Lagged 4-corner camera viewfinder frame
      frame.style.opacity = curFrameOpacity.toFixed(3);
      frame.style.width = `${curW.toFixed(1)}px`;
      frame.style.height = `${curH.toFixed(1)}px`;
      frame.style.transform = `translate3d(${frameX.toFixed(2)}px, ${frameY.toFixed(
        2
      )}px, 0) translate(-50%, -50%)`;

      // Optical Hero circular inversion lens
      if (curLensScale > 0.015) {
        lens.style.opacity = Math.min(1, curLensScale).toFixed(3);
        lens.style.transform = `translate3d(${frameX.toFixed(2)}px, ${frameY.toFixed(
          2
        )}px, 0) translate(-50%, -50%) scale(${curLensScale.toFixed(3)})`;
      } else {
        lens.style.opacity = "0";
      }

      // High-contrast studio HUD label badge (`LIVE ↗`, `INSPECT ↗`, `FOCUS`, `READ ↗`)
      if (curBadgeOpacity > 0.015) {
        const bScale = 0.9 + curBadgeOpacity * 0.1 * (isPressed ? 0.93 : 1);
        badgeWrap.style.opacity = curBadgeOpacity.toFixed(3);
        badgeWrap.style.transform = `translate3d(${frameX.toFixed(2)}px, ${frameY.toFixed(
          2
        )}px, 0) translate(-50%, -50%) scale(${bScale.toFixed(3)})`;
      } else {
        badgeWrap.style.opacity = "0";
      }

      // Crisp mechanical shutter click pulse
      if (shutterActive) {
        shutterProgress = Math.min(1, shutterProgress + 0.085);
        const eased = 1 - Math.pow(1 - shutterProgress, 3);
        const size = 24 + eased * 38;
        const alpha = (1 - eased) * 0.65;
        shutter.style.opacity = alpha.toFixed(3);
        shutter.style.width = `${size.toFixed(1)}px`;
        shutter.style.height = `${size.toFixed(1)}px`;
        shutter.style.transform = `translate3d(${shutterX.toFixed(1)}px, ${shutterY.toFixed(
          1
        )}px, 0) translate(-50%, -50%)`;

        if (shutterProgress >= 1) {
          shutterActive = false;
          shutter.style.opacity = "0";
        }
      }

      const settled =
        !shutterActive &&
        Math.hypot(dx, dy) < 0.15 &&
        Math.abs(effW - curW) < 0.15 &&
        Math.abs(effH - curH) < 0.15 &&
        Math.abs(effFrameAlpha - curFrameOpacity) < 0.008 &&
        Math.abs(effReticleAlpha - curReticleOpacity) < 0.008 &&
        Math.abs(effLensScale - curLensScale) < 0.008 &&
        Math.abs(effBadgeAlpha - curBadgeOpacity) < 0.008;

      if (settled) {
        idleFrames += 1;
      } else {
        idleFrames = 0;
      }

      if (idleFrames > 8) {
        rafId = null;
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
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

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mousedown", onMouseDown, { passive: true });
    window.addEventListener("mouseup", onMouseUp, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave, { passive: true });
    window.addEventListener("blur", onWindowBlur, { passive: true });

    return () => {
      html.removeAttribute("data-studio-cursor");
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("blur", onWindowBlur);
    };
  }, [isDisabledRoute]);

  if (isDisabledRoute) {
    return null;
  }

  return (
    <>
      {/* Tactile Mechanical Shutter Pulse Ring (Click Feedback) */}
      <div
        ref={shutterRef}
        aria-hidden="true"
        className="print:hidden pointer-events-none fixed top-0 left-0 z-[9996] hidden md:block rounded-full border border-white/90 mix-blend-difference opacity-0 will-change-transform"
        style={{ width: 24, height: 24 }}
      />

      {/* Optical Circular Aperture Lens (Expands over Hero Display Typography & Portrait) */}
      <div
        ref={lensRef}
        aria-hidden="true"
        className="print:hidden pointer-events-none fixed top-0 left-0 z-[9997] hidden md:block rounded-full bg-white mix-blend-difference opacity-0 will-change-transform"
        style={{ width: 64, height: 64 }}
      />

      {/* Lagged 4-Corner Camera Autofocus Viewfinder Brackets (`⌜ ⌝ ⌞ ⌟`) */}
      <div
        ref={frameRef}
        aria-hidden="true"
        className="print:hidden pointer-events-none fixed top-0 left-0 z-[9998] hidden md:block mix-blend-difference opacity-0 will-change-transform"
        style={{ width: 30, height: 30 }}
      >
        {/* Top-left bracket */}
        <span className="absolute top-0 left-0 w-[8px] h-[8px] border-t-[1.5px] border-l-[1.5px] border-white rounded-tl-[3px]" />
        {/* Top-right bracket */}
        <span className="absolute top-0 right-0 w-[8px] h-[8px] border-t-[1.5px] border-r-[1.5px] border-white rounded-tr-[3px]" />
        {/* Bottom-left bracket */}
        <span className="absolute bottom-0 left-0 w-[8px] h-[8px] border-b-[1.5px] border-l-[1.5px] border-white rounded-bl-[3px]" />
        {/* Bottom-right bracket */}
        <span className="absolute bottom-0 right-0 w-[8px] h-[8px] border-b-[1.5px] border-r-[1.5px] border-white rounded-br-[3px]" />
      </div>

      {/* Zero-Lag Exact Precision Center Optical Reticle */}
      <div
        ref={reticleRef}
        aria-hidden="true"
        className="print:hidden pointer-events-none fixed top-0 left-0 z-[9999] hidden md:flex items-center justify-center mix-blend-difference opacity-0 will-change-transform"
        style={{ width: 18, height: 18 }}
      >
        {/* Subtle micro crosshair ticks */}
        <div
          ref={crossRef}
          className="absolute inset-0 transition-opacity duration-150"
          style={{ opacity: 0.58 }}
        >
          <span className="absolute top-0 left-1/2 -translate-x-1/2 w-[1px] h-[3.5px] bg-white" />
          <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[1px] h-[3.5px] bg-white" />
          <span className="absolute left-0 top-1/2 -translate-y-1/2 h-[1px] w-[3.5px] bg-white" />
          <span className="absolute right-0 top-1/2 -translate-y-1/2 h-[1px] w-[3.5px] bg-white" />
        </div>
        {/* Crisp center optical point */}
        <span
          ref={dotRef}
          className="w-[4.5px] h-[4.5px] rounded-full bg-white transition-transform duration-150"
        />
      </div>

      {/* Solid High-Contrast Studio HUD Action Badge (`LIVE ↗`, `INSPECT ↗`, `FOCUS`, `READ ↗`) */}
      <div
        ref={badgeWrapRef}
        aria-hidden="true"
        className="print:hidden pointer-events-none fixed top-0 left-0 z-[10000] hidden md:flex items-center justify-center opacity-0 will-change-transform"
      >
        <span
          ref={badgeTextRef}
          className="px-3 py-1.5 rounded-lg bg-[var(--inverse-bg)] text-[var(--inverse-fg)] border border-[var(--border-strong)] font-mono text-[10px] font-medium uppercase tracking-[0.16em] whitespace-nowrap leading-none shadow-[0_10px_26px_rgba(0,0,0,0.3)]"
        />
      </div>
    </>
  );
}
