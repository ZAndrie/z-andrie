"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

interface TrailPoint {
  x: number;
  y: number;
  age: number;
}

interface ClickRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

type CursorMode = "default" | "headline" | "link" | "view" | "text" | "scrollbar";

/**
 * Monochrome Editorial Custom Cursor:
 * - Inverting optical lens (`mix-blend-difference`) with velocity-driven squash/stretch
 *   that expands over large Times New Roman display typography for a print-negative reveal
 * - Lagged fine outer halo ring
 * - Whisper-thin fading calligraphic ink ribbon + click ripples rendered on a lightweight canvas
 * - Zero React re-renders during motion; rAF loop auto-sleeps when pointer is idle
 */
export default function CustomCursor() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  const isDisabledRoute = pathname.startsWith("/admin") || pathname.startsWith("/login");

  useEffect(() => {
    if (isDisabledRoute) return;
    if (
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    const lens = lensRef.current;
    const halo = haloRef.current;
    const label = labelRef.current;
    if (!canvas || !lens || !halo || !label) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // HiDPI canvas sizing
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Pointer physics state
    let visible = false;
    let mouseX = -200;
    let mouseY = -200;
    let lensX = -200;
    let lensY = -200;
    let haloX = -200;
    let haloY = -200;
    let currentSize = 16;
    let targetSize = 16;
    let currentHaloSize = 38;
    let targetHaloSize = 38;
    let currentHaloOpacity = 0.4;
    let targetHaloOpacity = 0.4;
    let currentLensOpacity = 1;
    let targetLensOpacity = 1;
    let isPressed = false;
    let mode: CursorMode = "default";
    let activeMagnetic: HTMLElement | null = null;

    const trail: TrailPoint[] = [];
    const ripples: ClickRipple[] = [];
    let rafId: number | null = null;
    let idleFrames = 0;

    const wake = () => {
      idleFrames = 0;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const setMode = (next: CursorMode, badgeText = "") => {
      if (mode === next && label.textContent === badgeText) return;
      mode = next;
      label.textContent = badgeText;

      switch (next) {
        case "headline":
          targetSize = 84;
          targetHaloSize = 104;
          targetHaloOpacity = 0.28;
          targetLensOpacity = 1;
          label.style.opacity = "0";
          break;
        case "view":
          targetSize = 62;
          targetHaloSize = 78;
          targetHaloOpacity = 0.35;
          targetLensOpacity = 1;
          label.style.opacity = badgeText ? "1" : "0";
          break;
        case "link":
          targetSize = 34;
          targetHaloSize = 52;
          targetHaloOpacity = 0.45;
          targetLensOpacity = 1;
          label.style.opacity = "0";
          break;
        case "scrollbar":
          targetSize = 10;
          targetHaloSize = 24;
          targetHaloOpacity = 0.25;
          targetLensOpacity = 0.85;
          label.style.opacity = "0";
          break;
        case "text":
          targetSize = 6;
          targetHaloSize = 18;
          targetHaloOpacity = 0.18;
          targetLensOpacity = 0.45;
          label.style.opacity = "0";
          break;
        default:
          targetSize = 16;
          targetHaloSize = 38;
          targetHaloOpacity = 0.35;
          targetLensOpacity = 1;
          label.style.opacity = "0";
          break;
      }
      wake();
    };

    const detectMode = (target: HTMLElement | null) => {
      if (!target) {
        setMode("default");
        return;
      }
      if (target.closest("[role='scrollbar']")) {
        setMode("scrollbar");
        return;
      }
      if (target.closest("input, textarea, select, [contenteditable='true']")) {
        setMode("text");
        return;
      }
      if (target.closest(".work-row")) {
        // Works row already shows the floating preview card; keep cursor compact and crisp
        setMode("link");
        return;
      }
      if (target.closest("#certificates article")) {
        setMode("view", "Inspect");
        return;
      }
      if (target.closest("a, button, [role='button'], .cursor-pointer")) {
        setMode("link");
        return;
      }
      if (target.closest("h1, #about h2, #contact h2, footer .font-display")) {
        setMode("headline");
        return;
      }
      setMode("default");
    };

    const onMouseMove = (e: MouseEvent) => {
      const firstShow = !visible;
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (firstShow) {
        visible = true;
        lensX = mouseX;
        lensY = mouseY;
        haloX = mouseX;
        haloY = mouseY;
      }

      // Push point to calligraphic ink ribbon only if pointer moved meaningfully
      const last = trail[trail.length - 1];
      if (!last || Math.hypot(mouseX - last.x, mouseY - last.y) > 2.5) {
        trail.push({ x: mouseX, y: mouseY, age: 0 });
        if (trail.length > 18) trail.shift();
      }

      // Subtle magnetic attraction on [data-magnetic] pills
      const magEl = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-magnetic]");
      if (activeMagnetic && activeMagnetic !== magEl) {
        activeMagnetic.style.transform = "";
        activeMagnetic = null;
      }
      if (magEl) {
        activeMagnetic = magEl;
        const rect = magEl.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.2;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.2;
        magEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      }

      detectMode(e.target as HTMLElement | null);
      wake();
    };

    const onMouseDown = (e: MouseEvent) => {
      isPressed = true;
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: Math.max(10, currentSize * 0.35),
        maxRadius: Math.max(46, currentSize * 1.4),
        alpha: 0.5,
      });
      wake();
    };

    const onMouseUp = () => {
      isPressed = false;
      wake();
    };

    const onMouseLeave = () => {
      visible = false;
      if (activeMagnetic) {
        activeMagnetic.style.transform = "";
        activeMagnetic = null;
      }
      lens.style.opacity = "0";
      halo.style.opacity = "0";
      wake();
    };

    const tick = () => {
      // Smooth spring interpolation
      const dxLens = mouseX - lensX;
      const dyLens = mouseY - lensY;
      lensX += dxLens * 0.28;
      lensY += dyLens * 0.28;

      const dxHalo = mouseX - haloX;
      const dyHalo = mouseY - haloY;
      haloX += dxHalo * 0.13;
      haloY += dyHalo * 0.13;

      const pressedScale = isPressed ? 0.82 : 1;
      const effTargetSize = targetSize * pressedScale;
      const effHaloSize = targetHaloSize * (isPressed ? 1.18 : 1);

      currentSize += (effTargetSize - currentSize) * 0.2;
      currentHaloSize += (effHaloSize - currentHaloSize) * 0.16;
      currentHaloOpacity += (targetHaloOpacity - currentHaloOpacity) * 0.16;
      currentLensOpacity += (targetLensOpacity - currentLensOpacity) * 0.18;

      // Velocity-driven subtle liquid squash & stretch along angle of motion
      const speed = Math.hypot(dxLens, dyLens);
      const squash = mode === "view" ? 0 : Math.min(speed * 0.012, 0.32);
      const angle = speed > 0.5 ? Math.atan2(dyLens, dxLens) : 0;
      const scaleX = 1 + squash;
      const scaleY = 1 - squash * 0.42;

      if (visible) {
        lens.style.opacity = String(currentLensOpacity);
        lens.style.width = `${currentSize.toFixed(1)}px`;
        lens.style.height = `${currentSize.toFixed(1)}px`;
        lens.style.transform = `translate3d(${lensX.toFixed(2)}px, ${lensY.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${angle.toFixed(3)}rad) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;

        // Counter-rotate inner serif label so text stays perfectly horizontal
        label.style.transform = `rotate(${(-angle).toFixed(3)}rad)`;

        halo.style.opacity = String(currentHaloOpacity);
        halo.style.width = `${currentHaloSize.toFixed(1)}px`;
        halo.style.height = `${currentHaloSize.toFixed(1)}px`;
        halo.style.transform = `translate3d(${haloX.toFixed(2)}px, ${haloY.toFixed(2)}px, 0) translate(-50%, -50%)`;
      }

      // Draw calligraphic ink ribbon & click ripples on lightweight difference canvas
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // Age & prune ribbon points
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].age += 1;
        if (trail[i].age > 14) {
          trail.splice(i, 1);
        }
      }

      if (trail.length > 2) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let i = 1; i < trail.length - 1; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const p2 = trail[i + 1];
          const mid1X = (p0.x + p1.x) * 0.5;
          const mid1Y = (p0.y + p1.y) * 0.5;
          const mid2X = (p1.x + p2.x) * 0.5;
          const mid2Y = (p1.y + p2.y) * 0.5;

          const life = Math.max(0, 1 - p1.age / 14);
          const progress = i / trail.length;
          const alpha = life * progress * 0.42;
          const width = Math.max(0.5, life * progress * 2.4);

          ctx.beginPath();
          ctx.moveTo(mid1X, mid1Y);
          ctx.quadraticCurveTo(p1.x, p1.y, mid2X, mid2Y);
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.lineWidth = width;
          ctx.stroke();
        }
      }

      // Draw expanding click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += (r.maxRadius - r.radius) * 0.16;
        r.alpha *= 0.87;

        if (r.alpha < 0.015) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${r.alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Auto-sleep loop when pointer settles and effects fade out (0% idle CPU)
      const settled =
        Math.hypot(dxLens, dyLens) < 0.15 &&
        Math.hypot(dxHalo, dyHalo) < 0.15 &&
        Math.abs(effTargetSize - currentSize) < 0.15 &&
        Math.abs(effHaloSize - currentHaloSize) < 0.15 &&
        trail.length <= 2 &&
        ripples.length === 0;

      if (settled) {
        idleFrames += 1;
      } else {
        idleFrames = 0;
      }

      if (idleFrames > 10) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        rafId = null;
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mousedown", onMouseDown, { passive: true });
    window.addEventListener("mouseup", onMouseUp, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (activeMagnetic) activeMagnetic.style.transform = "";
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("mouseleave", onMouseLeave);
    };
  }, [isDisabledRoute]);

  if (isDisabledRoute) {
    return null;
  }

  return (
    <>
      {/* Calligraphic Ink Ribbon & Click Ripples Canvas (Difference Blend = Pure Monochrome) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="print:hidden pointer-events-none fixed inset-0 z-[9997] hidden md:block mix-blend-difference"
      />

      {/* Lagged Fine Outer Halo Ring */}
      <div
        ref={haloRef}
        aria-hidden="true"
        className="print:hidden pointer-events-none fixed top-0 left-0 z-[9998] rounded-full border border-white/80 mix-blend-difference opacity-0 will-change-transform hidden md:block"
        style={{ width: 38, height: 38 }}
      />

      {/* Inverting Optical Lens Disc */}
      <div
        ref={lensRef}
        aria-hidden="true"
        className="print:hidden pointer-events-none fixed top-0 left-0 z-[9999] rounded-full bg-white mix-blend-difference opacity-0 will-change-transform hidden md:flex items-center justify-center"
        style={{ width: 16, height: 16 }}
      >
        <span
          ref={labelRef}
          className="font-display italic text-[13px] tracking-[0.02em] text-black opacity-0 transition-opacity duration-200 select-none leading-none"
        />
      </div>
    </>
  );
}
