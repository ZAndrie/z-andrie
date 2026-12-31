"use client";

import { useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { jumpToSection } from "@/lib/smoothScroll";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export default function Hero() {
  const containerRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        tl.fromTo(
          ".gsap-hero-word",
          { y: 36, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.08,
            duration: 0.72,
            clearProps: "transform,opacity",
          }
        )
          .fromTo(
            ".gsap-hero-portrait",
            { y: 28, opacity: 0, scale: 0.97 },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              duration: 0.78,
              clearProps: "transform,opacity",
            },
            "-=0.52"
          )
          .fromTo(
            ".gsap-hero-footer",
            { y: 16, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.55,
              clearProps: "transform,opacity",
            },
            "-=0.42"
          );

        // Subtle 1:1 scroll-linked vertical separation between portrait and giant typography
        gsap.fromTo(
          ".gsap-hero-portrait-parallax",
          { y: 0 },
          {
            y: -44,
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
          ".gsap-hero-type-parallax",
          { y: 0 },
          {
            y: -72,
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

  const handleJump = useCallback((e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    jumpToSection(id, 0.45);
  }, []);

  return (
    <section
      ref={containerRef}
      id="home"
      className="relative w-full min-h-[max(38rem,100svh)] flex flex-col justify-between bg-transparent text-[var(--fg)] px-5 sm:px-8 md:px-14 pt-24 pb-28 md:pb-10 border-b border-[var(--border)] select-none overflow-hidden"
    >
      {/* Subtle architectural graph grid backdrop confined softly to hero center */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 studio-grid-bg opacity-45"
        style={{
          maskImage: "radial-gradient(ellipse 70% 62% at 50% 48%, black 15%, transparent 78%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 70% 62% at 50% 48%, black 15%, transparent 78%)",
        }}
      />

      {/* Top spacer matching minimal wordmark bar */}
      <div className="h-2 sm:h-4" aria-hidden="true" />

      {/* Center Layered Portrait-Type Sandwich Lockup */}
      <div className="relative w-full max-w-[1280px] mx-auto my-auto flex flex-col items-center justify-center py-6 md:py-0">
        {/* Desktop & Tablet Layered Sandwich (`Z ANDRIE` behind -> Portrait cutout middle -> `BARRABA` outline crossing front) */}
        <div
          data-cursor="lens"
          className="relative w-full min-h-[390px] sm:min-h-[460px] md:min-h-[540px] lg:min-h-[600px] flex flex-col items-center justify-center"
        >
          {/* LAYER 1 (z-0): Solid Display Typography behind the cutout portrait */}
          <div className="gsap-hero-type-parallax relative z-0 w-full flex flex-col items-center justify-center pointer-events-none will-change-transform">
            <h1
              aria-label="Z Andrie Barraba — Full-Stack Developer"
              className="w-full text-center font-display font-bold uppercase text-[clamp(3.35rem,13vw,11.2rem)] leading-[0.88] tracking-[0.015em] text-[var(--white)]"
            >
              <span className="gsap-hero-word block">Z ANDRIE</span>
              <span className="gsap-hero-word block mt-1 sm:mt-2">BARRABA</span>
            </h1>
          </div>

          {/* LAYER 2 (z-10): Monochrome Studio Cutout Portrait */}
          <div className="gsap-hero-portrait-parallax pointer-events-none absolute inset-x-0 bottom-[-14px] sm:bottom-[-18px] md:bottom-[-24px] z-10 flex justify-center will-change-transform">
            <div className="gsap-hero-portrait relative w-[260px] sm:w-[340px] md:w-[410px] lg:w-[465px]">
              <Image
                src="/profile-editorial.png"
                alt="Z Andrie Barraba"
                width={840}
                height={930}
                priority
                sizes="(max-width: 640px) 260px, (max-width: 1024px) 410px, 465px"
                className="block w-full h-auto hero-portrait-mask contrast-[1.06] select-none pointer-events-none"
              />
            </div>
          </div>

          {/* LAYER 3 (z-20): Matching Hollow Stroke Front Layer crossing cleanly over his black tee & camera */}
          <div
            aria-hidden="true"
            className="gsap-hero-type-parallax pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center will-change-transform"
          >
            <div className="w-full text-center font-display font-bold uppercase text-[clamp(3.35rem,13vw,11.2rem)] leading-[0.88] tracking-[0.015em]">
              <span className="block opacity-0">Z ANDRIE</span>
              <span className="gsap-hero-word block mt-1 sm:mt-2 hero-line-outline">BARRABA</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Architectural Hero Footer: Positioning Statement Left + Sharp Square CTAs Right */}
      <div className="gsap-hero-footer relative z-30 w-full max-w-[1280px] mx-auto pt-5 border-t border-[var(--border)] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex flex-col gap-2 max-w-[520px]">
          <p className="text-[15px] sm:text-[17px] leading-[1.55] text-[var(--fg)] font-normal">
            Full-stack developer building fast web applications, structured systems, and calm
            digital interfaces.
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
            <span className="inline-flex items-center gap-2 text-[var(--fg)]/85">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--fg)] animate-pulse" />
              Available for projects
            </span>
            <span aria-hidden="true" className="opacity-35">
              ·
            </span>
            <span>Digos City, Philippines</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/#works"
            onClick={(e) => handleJump(e, "works")}
            className="btn-studio-primary min-h-[46px]"
          >
            <span>View work</span>
            <span aria-hidden="true">↓</span>
          </Link>
          <Link href="/resume" prefetch className="btn-studio-ghost min-h-[46px]">
            <span>View CV</span>
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
