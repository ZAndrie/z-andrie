"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";

const WebGLHeroScene = dynamic(() => import("./WebGLHeroScene"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[var(--studio-frame-bg)] font-mono text-[10px] tracking-[0.2em] uppercase text-[#8c8982]">
      Loading 3D Studio…
    </div>
  ),
});

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface Global3DSceneProps {
  framed?: boolean;
}

/**
 * Interactive 3D Studio Room container.
 * In the redesigned editorial layout, mounts inside the Hero architectural diorama frame
 * and automatically pauses offscreen so the rest of the page stays ultra-crisp and fast.
 */
export default function Global3DScene({ framed = true }: Global3DSceneProps) {
  const isReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );

  if (isReducedMotion) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center bg-[var(--studio-frame-bg)] text-[#8c8982] font-mono text-[11px] tracking-[0.16em] uppercase p-6 text-center"
        aria-hidden="true"
      >
        <span>3D Studio Paused</span>
        <span className="text-[10px] opacity-60 mt-1">Reduced Motion Preference Active</span>
      </div>
    );
  }

  return <WebGLHeroScene framed={framed} />;
}
