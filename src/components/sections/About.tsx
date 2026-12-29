"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export default function About() {
  const containerRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Snappy baseline curtain mask reveal starting as soon as About enters viewport
        gsap.fromTo(
          ".gsap-about-curtain",
          { clipPath: "inset(0 0 100% 0)", y: 28, opacity: 0.25 },
          {
            clipPath: "inset(0 0 0% 0)",
            y: 0,
            opacity: 1,
            duration: 0.52,
            stagger: 0.06,
            ease: "power3.out",
            clearProps: "transform,opacity,clipPath",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top 96%",
              once: true,
            },
          }
        );

        // Portrait entrance fade
        gsap.fromTo(
          ".gsap-about-portrait-wrap",
          { opacity: 0.2 },
          {
            opacity: 1,
            duration: 0.48,
            ease: "power2.out",
            clearProps: "opacity",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top 96%",
              once: true,
            },
          }
        );

        // Architectural hairline drawing across the bottom of the About stage
        gsap.fromTo(
          ".gsap-about-rule",
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.6,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top 92%",
              once: true,
            },
          }
        );

        // 1:1 scroll-locked portrait rise emerging cleanly out of the bottom hairline
        gsap.fromTo(
          ".gsap-about-portrait",
          { y: 60, scale: 0.965 },
          {
            y: 0,
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top bottom",
              end: "center 55%",
              scrub: true,
            },
          }
        );
      });

      // Desktop-only 1:1 multi-plane vertical depth between text column and portrait
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-about-copy-plane",
          { y: 36 },
          {
            y: -24,
            ease: "none",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      });
    },
    { scope: containerRef }
  );

  return (
    <section
      ref={containerRef}
      id="about"
      className="pt-20 md:pt-32 pb-10 md:pb-16 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10 overflow-x-clip"
    >
      <div className="max-w-[1160px] mx-auto">
        {/* Editorial Chapter Folio Header */}
        <div className="relative pb-3.5 mb-10 sm:mb-14 flex items-baseline justify-between gap-4">
          <span className="gsap-about-curtain editorial-kicker text-[var(--muted)]">
            01 · Profile
          </span>
          <span className="gsap-about-curtain font-display italic text-[15px] text-[var(--muted)]">
            About the author
          </span>
          <div
            aria-hidden="true"
            className="gsap-about-rule pointer-events-none absolute bottom-0 inset-x-0 editorial-rule-double origin-left"
          />
        </div>

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-end overflow-hidden">
          {/* Left: Editorial Feature Spread (Display Greeting + Serif Lead Deck + Clean Body + Colophon) */}
          <div className="gsap-about-copy-plane lg:col-span-6 space-y-6 sm:space-y-7 pb-4 lg:pb-16 will-change-transform">
            <h2 className="gsap-about-curtain font-display text-[36px] sm:text-[52px] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
              Hi, I&apos;m <span className="italic">Z Andrie.</span>
            </h2>

            <p className="gsap-about-curtain font-display text-[21px] sm:text-[27px] md:text-[29px] leading-[1.35] tracking-[-0.012em] text-[var(--fg)] font-normal">
              I design and develop fast, future-ready web applications for teams and projects
              where usability, clear engineering, and thoughtful design matter equally.
            </p>

            <p className="gsap-about-curtain text-[14px] sm:text-[15px] leading-[1.78] text-[var(--muted)] max-w-[490px]">
              Based in Digos City, Philippines — studying BS Information Technology and serving
              as an LIRC Student Assistant at Cor Jesu College while shipping full-stack tools,
              interfaces, and quality-tested software.
            </p>

            {/* Quiet Typographic Colophon Strip (Pure Hairline Print Metadata) */}
            <dl className="gsap-about-curtain pt-5 border-t border-[var(--border)] grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 max-w-[500px]">
              <div>
                <dt className="editorial-kicker text-[var(--subtle)] mb-1">Focus</dt>
                <dd className="text-[13px] text-[var(--fg)]">Full-Stack &amp; UI/UX</dd>
              </div>
              <div>
                <dt className="editorial-kicker text-[var(--subtle)] mb-1">Institution</dt>
                <dd className="text-[13px] text-[var(--fg)]">Cor Jesu College</dd>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <dt className="editorial-kicker text-[var(--subtle)] mb-1">Location</dt>
                <dd className="text-[13px] text-[var(--fg)]">Digos City, PH</dd>
              </div>
            </dl>
          </div>

          {/* Right: Seamless Borderless Monochrome Editorial Portrait Grounded on Hairline */}
          <div className="gsap-about-portrait-wrap lg:col-span-6 relative flex justify-center lg:justify-end items-end">
            <span
              aria-hidden="true"
              className="hidden lg:block absolute left-4 bottom-4 editorial-kicker text-[var(--subtle)] z-20 select-none"
            >
              Fig. 01 — Portrait
            </span>
            <div className="gsap-about-portrait relative w-full max-w-[320px] sm:max-w-[420px] lg:max-w-[480px] will-change-transform">
              {/* Restrained atmospheric depth wash for crisp silhouette separation in dark mode */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 top-[8%] about-portrait-aura"
              />
              <Image
                src="/profile-editorial.png"
                alt="Z Andrie"
                width={840}
                height={930}
                priority
                sizes="(max-width: 1024px) 92vw, 480px"
                className="relative z-10 block w-full h-auto select-none pointer-events-none about-portrait-img"
              />
            </div>
          </div>

          {/* Animated Bottom Architectural Hairline */}
          <div
            aria-hidden="true"
            className="gsap-about-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
          />
        </div>
      </div>
    </section>
  );
}
