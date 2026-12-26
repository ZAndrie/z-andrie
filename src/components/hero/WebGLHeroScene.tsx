"use client";

import React, { useRef, useMemo, useEffect, useState } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import RoomScene3D from "./RoomScene3D";

interface WebGLHeroSceneProps {
  framed?: boolean;
  onTelemetryUpdate?: (data: { x: number; y: number; focus: number; target: string }) => void;
}

/**
 * Interactive 3D Studio Room Canvas.
 * Supports framed hero diorama mode (with automatic IntersectionObserver pause offscreen)
 * and smooth pointer tracking across the Hero viewport.
 */
export default function WebGLHeroScene({
  framed = true,
  onTelemetryUpdate,
}: WebGLHeroSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0, active: false });
  const [inView, setInView] = useState(true);

  const dpr = useMemo(() => {
    if (typeof window === "undefined") return 1;
    const urlParams = new URLSearchParams(window.location.search);
    const dprParam = parseFloat(urlParams.get("dpr") || "");

    const isLowPower =
      (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
      ((navigator as unknown as { deviceMemory?: number }).deviceMemory &&
        (navigator as unknown as { deviceMemory?: number }).deviceMemory! <= 4) ||
      window.innerWidth <= 640;

    const baseDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    return !isNaN(dprParam) ? dprParam : isLowPower ? Math.min(baseDpr, 1.1) : baseDpr;
  }, []);

  // Pause rendering when scrolled away from the Hero
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          setInView(entries[0].isIntersecting);
        }
      },
      { rootMargin: "150px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Track pointer smoothly relative to viewport/frame so lamp reacts immediately
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const el = containerRef.current;
      if (framed && el) {
        const rect = el.getBoundingClientRect();
        // If pointer is inside or near the Hero, compute relative normalized coords
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / Math.max(rect.width * 0.65, 220)));
        const ny = Math.max(-1, Math.min(1, -((e.clientY - cy) / Math.max(rect.height * 0.65, 180))));
        pointerRef.current = { x: nx, y: ny, active: true };
      } else {
        const x = (e.clientX / window.innerWidth) * 2 - 1;
        const y = -((e.clientY / window.innerHeight) * 2 - 1);
        pointerRef.current = { x, y, active: true };
      }
    };

    const handlePointerLeave = () => {
      pointerRef.current = { x: 0, y: 0, active: false };
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
    };
  }, [framed]);

  return (
    <div
      ref={containerRef}
      className={
        framed
          ? "relative w-full h-full select-none overflow-hidden bg-[#0a0a09]"
          : "fixed inset-0 w-full h-full pointer-events-none z-0 select-none overflow-hidden"
      }
      aria-hidden="true"
    >
      <Canvas
        frameloop={inView ? "always" : "never"}
        dpr={dpr}
        camera={{
          position: framed ? [0, 0.72, 4.95] : [0, 1.05, 5.8],
          fov: framed ? 34 : 38,
          near: 0.1,
          far: 30,
        }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.3;
          gl.domElement.addEventListener("webglcontextlost", (e) => e.preventDefault());
        }}
      >
        <RoomScene3D
          pointerRef={pointerRef}
          heroOnly={framed}
          onTelemetryUpdate={onTelemetryUpdate}
        />
      </Canvas>
    </div>
  );
}
