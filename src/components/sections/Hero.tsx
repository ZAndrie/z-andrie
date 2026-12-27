"use client";

import { useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { scrollToTarget } from "@/lib/smoothScroll";

const HERO_LINES = [
  { text: "Full-Stack", className: "self-start md:ml-[2%]" },
  { text: "& Creative", className: "self-end md:mr-[2%]", italicAmpersand: true },
  { text: "Developer", className: "self-center" },
];

export default function Hero() {
  const containerRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Subtle entrance reveal
  useGSAP(
    () => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".gsap-hero-line", {
        opacity: 0,
        y: 36,
        stagger: 0.1,
        duration: 0.85,
        clearProps: "transform,opacity",
      }).from(
        ".gsap-hero-bottom",
        {
          opacity: 0,
          y: 16,
          duration: 0.65,
          clearProps: "transform,opacity",
        },
        "-=0.45"
      );
    },
    { scope: containerRef }
  );

  // Signature magnetic split-text letter physics on desktop pointer hover
  useEffect(() => {
    const heading = headingRef.current;
    if (
      !heading ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const chars = Array.from(heading.querySelectorAll<HTMLElement>(".magnetic-char"));
    const radius = 150;

    const handleMove = (e: MouseEvent) => {
      const mx = e.clientX;
      const my = e.clientY;

      for (let i = 0; i < chars.length; i++) {
        const el = chars[i];
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = cx - mx;
        const dy = cy - my;
        const dist = Math.hypot(dx, dy);

        if (dist < radius && dist > 0.001) {
          const force = (1 - dist / radius) * 18;
          const tx = (dx / dist) * force;
          const ty = (dy / dist) * force;
          const rot = (dx / radius) * 6;
          el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
        } else if (el.style.transform !== "") {
          el.style.transform = "";
        }
      }
    };

    const handleLeave = () => {
      for (let i = 0; i < chars.length; i++) {
        chars[i].style.transform = "";
      }
    };

    heading.addEventListener("mousemove", handleMove, { passive: true });
    heading.addEventListener("mouseleave", handleLeave);

    return () => {
      heading.removeEventListener("mousemove", handleMove);
      heading.removeEventListener("mouseleave", handleLeave);
    };
  }, []);

  const handleJump = useCallback((e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      scrollToTarget(el, { duration: 0.85 });
      history.pushState(null, "", `/#${id}`);
    }
  }, []);

  return (
    <section
      ref={containerRef}
      id="home"
      className="relative w-full min-h-[100svh] flex flex-col justify-between bg-transparent text-[var(--fg)] px-5 sm:px-6 md:px-14 pt-24 pb-8 sm:pb-10 md:pb-12 select-none"
    >
      {/* Top spacer matching minimal wordmark height */}
      <div className="h-4" aria-hidden="true" />

      {/* Center Monumental Staggered Times New Roman Display */}
      <div className="w-full max-w-[960px] mx-auto my-auto py-6 sm:py-8">
        <h1
          ref={headingRef}
          aria-label="Full-Stack & Creative Developer"
          className="font-display text-[clamp(2.65rem,11.2vw,8.6rem)] leading-[1.02] sm:leading-[0.98] tracking-[-0.03em] text-[var(--fg)] flex flex-col gap-1 sm:gap-2 cursor-default"
        >
          {HERO_LINES.map((line, lineIdx) => (
            <span key={lineIdx} className={`gsap-hero-line block max-w-full ${line.className}`}>
              {Array.from(line.text).map((char, charIdx) => {
                if (char === " ") {
                  return (
                    <span key={charIdx} className="inline-block w-[0.26em]">
                      &nbsp;
                    </span>
                  );
                }
                const isAmpersand = line.italicAmpersand && char === "&";
                return (
                  <span
                    key={charIdx}
                    className={`magnetic-char ${isAmpersand ? "italic pr-[0.06em]" : ""}`}
                  >
                    {char}
                  </span>
                );
              })}
            </span>
          ))}
        </h1>
      </div>

      {/* Bottom Anchors: Single Matte Pill CTA Left + Quiet Location Right */}
      <div className="gsap-hero-bottom w-full flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/#contact"
          onClick={(e) => handleJump(e, "contact")}
          data-magnetic
          className="pill-cta min-h-[46px] cursor-pointer"
        >
          Start a project
        </Link>

        <div className="flex items-center gap-5 sm:gap-6 text-[13px] text-[var(--muted)]">
          <Link
            href="/#works"
            onClick={(e) => handleJump(e, "works")}
            className="min-h-[44px] inline-flex items-center hover:text-[var(--fg)] transition-colors"
          >
            Selected works ↓
          </Link>
          <span className="hidden sm:inline opacity-60">Digos City, PH</span>
        </div>
      </div>
    </section>
  );
}
