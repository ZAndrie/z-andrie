"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { jumpToSection } from "@/lib/smoothScroll";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

function formatManilaTime(): string {
  try {
    return (
      new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Manila",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }).format(new Date()) + " PHT"
    );
  } catch {
    return "";
  }
}

const HERO_LINES = [
  { text: "Full-Stack", className: "self-start md:ml-[2%]" },
  { text: "& Creative", className: "self-end md:mr-[2%]", italicAmpersand: true },
  { text: "Developer", className: "self-center" },
];

export default function Hero() {
  const containerRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [localTime, setLocalTime] = useState<string>("");

  // Live Digos City / Philippine Standard Time clock (client-hydrated to prevent SSR mismatch)
  useEffect(() => {
    setLocalTime(formatManilaTime());
    const interval = window.setInterval(() => {
      setLocalTime(formatManilaTime());
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  // Editorial curtain entrance + rich weighted scroll-linked kinetic exit parallax
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        tl.fromTo(
          ".gsap-hero-line",
          { clipPath: "inset(0 0 100% 0)", y: 40, opacity: 0.25 },
          {
            clipPath: "inset(0 0 0% 0)",
            y: 0,
            opacity: 1,
            stagger: 0.07,
            duration: 0.72,
            clearProps: "transform,opacity,clipPath",
          }
        ).fromTo(
          ".gsap-hero-bottom-inner",
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            clearProps: "transform,opacity",
          },
          "-=0.4"
        );

        // 1:1 scroll-locked vertical lift & gentle scale settle (keep full crisp opacity)
        gsap.fromTo(
          ".gsap-hero-stage",
          { y: 0, scale: 1 },
          {
            y: -84,
            scale: 0.96,
            ease: "none",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          }
        );

        // Separate outer wrapper for gentle vertical lift only — CTA & links stay 100% legible
        gsap.fromTo(
          ".gsap-hero-bottom",
          { y: 0 },
          {
            y: -24,
            ease: "none",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      });

      // Desktop-only 1:1 opposing horizontal kinetic typography drift per headline line
      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-hero-parallax-0",
          { x: 0 },
          {
            x: -95,
            ease: "none",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          }
        );
        gsap.fromTo(
          ".gsap-hero-parallax-1",
          { x: 0 },
          {
            x: 95,
            ease: "none",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          }
        );
        gsap.fromTo(
          ".gsap-hero-parallax-2",
          { x: 0 },
          {
            x: -44,
            ease: "none",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      });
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
    jumpToSection(id, 0.85);
  }, []);

  return (
    <section
      ref={containerRef}
      id="home"
      className="relative w-full min-h-[100svh] flex flex-col justify-between bg-transparent text-[var(--fg)] px-5 sm:px-6 md:px-14 pt-24 pb-8 sm:pb-10 md:pb-12 select-none overflow-x-clip"
    >
      {/* Top spacer matching minimal wordmark height */}
      <div className="h-4" aria-hidden="true" />

      {/* Center Monumental Staggered Times New Roman Display */}
      <div className="gsap-hero-stage w-full max-w-[960px] mx-auto my-auto py-6 sm:py-8 will-change-transform">
        <h1
          ref={headingRef}
          aria-label="Full-Stack & Creative Developer"
          className="font-display text-[clamp(2.65rem,11.2vw,8.6rem)] leading-[1.02] sm:leading-[0.98] tracking-[-0.03em] text-[var(--fg)] flex flex-col gap-1 sm:gap-2 cursor-default"
        >
          {HERO_LINES.map((line, lineIdx) => (
            <span
              key={lineIdx}
              className={`gsap-hero-parallax-${lineIdx} block max-w-full will-change-transform ${line.className}`}
            >
              <span className="gsap-hero-line block">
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
            </span>
          ))}
        </h1>
      </div>

      {/* Bottom Anchors: Matte Pill CTA + Availability Left, Works & Live Local Clock Right */}
      <div className="gsap-hero-bottom w-full will-change-transform">
        <div className="gsap-hero-bottom-inner w-full flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            <Link
              href="/#contact"
              onClick={(e) => handleJump(e, "contact")}
              data-magnetic
              className="pill-cta min-h-[46px] cursor-pointer"
            >
              Start a project
            </Link>

            <span
              className="inline-flex items-center gap-2.5 text-[12px] text-[var(--muted)] tracking-[0.01em]"
              aria-label="Currently available for freelance and collaborations"
            >
              <span className="relative inline-flex h-2 w-2 items-center justify-center">
                <span
                  aria-hidden="true"
                  className="availability-pulse absolute inline-flex h-full w-full rounded-full bg-[var(--fg)]/45"
                />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--fg)]" />
              </span>
              <span>Available for work</span>
            </span>
          </div>

          <div className="flex items-center gap-4 sm:gap-6 text-[13px] text-[var(--muted)]">
            <Link
              href="/#works"
              onClick={(e) => handleJump(e, "works")}
              className="min-h-[44px] inline-flex items-center hover:text-[var(--fg)] transition-colors"
            >
              Selected works ↓
            </Link>
            <span className="hidden sm:inline-flex items-center gap-2 text-[12px] text-[var(--muted)] tabular-nums">
              <span aria-hidden="true" className="opacity-35">
                ·
              </span>
              <span>Digos City, PH</span>
              {localTime && (
                <>
                  <span aria-hidden="true" className="opacity-35">
                    |
                  </span>
                  <time className="font-mono text-[11px] tracking-[0.02em] opacity-85">
                    {localTime}
                  </time>
                </>
              )}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
