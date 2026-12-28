"use client";

import { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { jumpToSection } from "@/lib/smoothScroll";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const CORE_FOCUS = [
  { label: "Frontend & UI", detail: "React · Next.js · TypeScript · GSAP · Tailwind CSS" },
  { label: "Backend & Data", detail: "PHP · Laravel · Node.js · MySQL · PostgreSQL" },
  { label: "Design & QA", detail: "Figma · Responsive Systems · Manual & Regression Testing" },
];

export default function About({
  certificateCount = 9,
  projectCount = 10,
}: {
  certificateCount?: number;
  projectCount?: number;
}) {
  const containerRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-about-top-rule",
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.55,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top 98%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-about-head",
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.42,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top 98%",
              once: true,
            },
          }
        );

        // Snappy baseline curtain mask reveal starting as soon as About enters viewport
        gsap.fromTo(
          ".gsap-about-curtain",
          { clipPath: "inset(0 0 100% 0)", y: 26, opacity: 0.25 },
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

        gsap.fromTo(
          ".gsap-about-ledger",
          { opacity: 0.2, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.48,
            stagger: 0.06,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top 94%",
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
              start: "top 90%",
              once: true,
            },
          }
        );
      });

      // Desktop-only 1:1 multi-plane vertical depth between bio and identity ledger
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-about-copy-plane",
          { y: 24 },
          {
            y: -16,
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
      className="pt-20 md:pt-28 pb-14 md:pb-20 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10 overflow-x-clip"
    >
      <div className="max-w-[1160px] mx-auto">
        {/* Quiet Section Header + Drawing Hairline */}
        <div className="relative pb-4 mb-12 sm:mb-16 flex items-center justify-between text-[13px] text-[var(--muted)]">
          <span className="gsap-about-head">About me</span>
          <span className="gsap-about-head">Digos City, Philippines</span>
          <div
            aria-hidden="true"
            className="gsap-about-top-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
          />
        </div>

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start pb-14 sm:pb-16">
          {/* Left: Editorial Bio + Italic Pull-Quote */}
          <div className="gsap-about-copy-plane lg:col-span-7 space-y-6 will-change-transform">
            <h2 className="gsap-about-curtain font-display text-[clamp(2.1rem,5vw,3.6rem)] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
              Turning clear ideas into enduring software.
            </h2>

            <p className="gsap-about-curtain text-[18px] sm:text-[22px] leading-[1.5] tracking-[-0.012em] text-[var(--fg)]/90 font-normal max-w-[600px]">
              I design and develop fast, future-ready web applications for teams and projects
              where usability, clear engineering, and thoughtful design matter equally.
            </p>

            <p className="gsap-about-curtain text-[14px] sm:text-[15px] leading-[1.78] text-[var(--muted)] max-w-[560px]">
              Currently pursuing a BS in Information Technology and serving as an LIRC Student
              Assistant at Cor Jesu College in Digos City — shipping full-stack platforms,
              editorial interfaces, and carefully tested tools across {projectCount}+ published
              builds.
            </p>

            {/* Restrained Editorial Pull-Quote in Italic Times New Roman */}
            <blockquote className="gsap-about-curtain pt-6 mt-2 border-t border-[var(--border)] max-w-[540px]">
              <p className="font-display italic text-[19px] sm:text-[22px] leading-[1.48] tracking-[-0.01em] text-[var(--fg)]/85">
                &ldquo;Good software shouldn&apos;t feel loud — it should feel effortless,
                enduring, and quietly dependable.&rdquo;
              </p>
            </blockquote>
          </div>

          {/* Right: Architectural Identity, Verified Credential Highlight & Focus Ledger */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {/* Academic & Role Anchor Card */}
            <div className="gsap-about-ledger border border-[var(--border)] bg-[var(--bg)]/65 backdrop-blur-[2px] p-5 sm:p-6">
              <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)] mb-2">
                Current Focus
              </span>
              <h3 className="font-display text-[24px] leading-[1.15] text-[var(--fg)]">
                B.S. Information Technology
              </h3>
              <p className="text-[13px] text-[var(--muted)] mt-1.5">
                Cor Jesu College · LIRC Student Assistant (2023 — 2027)
              </p>
            </div>

            {/* Verified Credentials Highlight Callout */}
            <Link
              href="/#certificates"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection("certificates", 0.8);
              }}
              className="gsap-about-ledger group border border-[var(--border)] hover:border-[var(--fg)] bg-[var(--bg)]/65 backdrop-blur-[2px] p-5 sm:p-6 flex items-start justify-between gap-4 transition-colors"
            >
              <div>
                <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)] mb-2">
                  <span aria-hidden="true" className="text-[var(--fg)]">
                    ✓
                  </span>
                  <span>Verified Record</span>
                </span>
                <p className="font-display text-[22px] leading-[1.15] text-[var(--fg)] group-hover:italic transition-all">
                  Cisco Security &amp; Technical Certified
                </p>
                <p className="text-[12px] text-[var(--muted)] mt-1.5 tabular-nums">
                  {String(certificateCount)} verified credentials across Cybersecurity, Rust &amp; Web
                </p>
              </div>
              <span
                aria-hidden="true"
                className="text-[14px] text-[var(--muted)] group-hover:text-[var(--fg)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 mt-1"
              >
                ↗
              </span>
            </Link>

            {/* Hairline Core Stack Summary */}
            <div className="gsap-about-ledger divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
              {CORE_FOCUS.map((row) => (
                <div key={row.label} className="py-3.5 flex flex-col gap-1">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg)]">
                    {row.label}
                  </span>
                  <span className="text-[13px] text-[var(--muted)]">{row.detail}</span>
                </div>
              ))}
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
