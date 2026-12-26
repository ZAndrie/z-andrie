"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

export default function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [cursorText, setCursorText] = useState("");

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      return;
    }

    const cursor = cursorRef.current;
    const dot = dotRef.current;
    const label = labelRef.current;
    if (!cursor || !dot) return;

    const xToCursor = gsap.quickTo(cursor, "x", { duration: 0.2, ease: "power2.out" });
    const yToCursor = gsap.quickTo(cursor, "y", { duration: 0.2, ease: "power2.out" });
    const xToDot = gsap.quickTo(dot, "x", { duration: 0.05, ease: "power1.out" });
    const yToDot = gsap.quickTo(dot, "y", { duration: 0.05, ease: "power1.out" });

    let currentHoverType: "none" | "link" | "view" = "none";

    const onMouseMove = (e: MouseEvent) => {
      xToCursor(e.clientX);
      yToCursor(e.clientY);
      xToDot(e.clientX);
      yToDot(e.clientY);
      gsap.to([cursor, dot], { opacity: 1, duration: 0.2, overwrite: "auto" });
    };

    const onMouseDown = () => {
      gsap.to(cursor, {
        scale: currentHoverType === "none" ? 0.82 : 1.35,
        duration: 0.14,
        ease: "power2.out",
      });
    };

    const onMouseUp = () => {
      gsap.to(cursor, {
        scale: currentHoverType === "none" ? 1 : currentHoverType === "view" ? 2.1 : 1.55,
        duration: 0.2,
        ease: "power2.out",
      });
    };

    const onMouseLeave = () => {
      gsap.to([cursor, dot], { opacity: 0, duration: 0.25 });
    };

    const handleElementHover = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest<HTMLElement>(
        "a, button, [role='button'], input, textarea, [data-cursor], .cursor-pointer"
      );

      if (interactive) {
        const cursorData = interactive.getAttribute("data-cursor");
        if (cursorData === "view") {
          if (currentHoverType !== "view") {
            currentHoverType = "view";
            setCursorText("VIEW");
            gsap.to(cursor, { scale: 2.1, duration: 0.22, ease: "power2.out" });
            gsap.to(dot, { opacity: 0, duration: 0.14 });
            if (label) gsap.to(label, { opacity: 1, scale: 1, duration: 0.2 });
          }
        } else if (currentHoverType !== "link") {
          currentHoverType = "link";
          setCursorText("");
          gsap.to(cursor, { scale: 1.55, duration: 0.22, ease: "power2.out" });
          gsap.to(dot, { opacity: 0, duration: 0.14 });
          if (label) gsap.to(label, { opacity: 0, scale: 0.8, duration: 0.14 });
        }
      } else if (currentHoverType !== "none") {
        currentHoverType = "none";
        setCursorText("");
        gsap.to(cursor, { scale: 1, duration: 0.22, ease: "power2.out" });
        gsap.to(dot, { opacity: 1, duration: 0.18 });
        if (label) gsap.to(label, { opacity: 0, scale: 0.8, duration: 0.14 });
      }
    };

    const handleMagneticMove = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        "[data-magnetic], .magnetic-btn"
      );
      if (!target) return;

      const rect = target.getBoundingClientRect();
      const relX = e.clientX - (rect.left + rect.width / 2);
      const relY = e.clientY - (rect.top + rect.height / 2);

      gsap.to(target, {
        x: relX * 0.18,
        y: relY * 0.18,
        duration: 0.35,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    const handleMagneticLeave = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        "[data-magnetic], .magnetic-btn"
      );
      if (!target) return;

      gsap.to(target, {
        x: 0,
        y: 0,
        duration: 0.4,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mouseover", handleElementHover, { passive: true });
    window.addEventListener("mousemove", handleMagneticMove, { passive: true });
    document.addEventListener("mouseout", handleMagneticLeave, { passive: true });
    window.addEventListener("mousedown", onMouseDown, { passive: true });
    window.addEventListener("mouseup", onMouseUp, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave, { passive: true });

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseover", handleElementHover);
      window.removeEventListener("mousemove", handleMagneticMove);
      document.removeEventListener("mouseout", handleMagneticLeave);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("mouseleave", onMouseLeave);
    };
  }, []);

  return (
    <>
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9999] -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full border border-[var(--fg)]/45 opacity-0 will-change-transform hidden md:flex items-center justify-center"
        style={{ transformOrigin: "center center" }}
      >
        <span
          ref={labelRef}
          className="text-[7px] font-mono tracking-[0.2em] text-[var(--fg)] opacity-0 scale-75 select-none pointer-events-none"
        >
          {cursorText}
        </span>
      </div>

      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9999] -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[var(--fg)] opacity-0 will-change-transform hidden md:block"
        style={{ transformOrigin: "center center" }}
      />
    </>
  );
}
