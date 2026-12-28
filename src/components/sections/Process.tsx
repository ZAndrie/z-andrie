"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const PROCESS_STEPS = [
  {
    num: "01",
    title: "Discovery & Scope",
    description:
      "Clarifying goals, users, and the cleanest architecture before a single line of code is written.",
  },
  {
    num: "02",
    title: "Design & Structure",
    description:
      "Mapping clear layouts, data models, and responsive breakpoints so every screen feels calm and intentional.",
  },
  {
    num: "03",
    title: "Build & Iteration",
    description:
      "Shipping working milestones early with live previews, steady progress updates, and timely refinements.",
  },
  {
    num: "04",
    title: "Testing & Handover",
    description:
      "Verifying edge cases, speed, and deployment — delivering clean, maintainable code ready to grow.",
  },
];

export default function Process() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-process-rule",
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.55,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 98%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-process-head",
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.42,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 98%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-process-title",
          { clipPath: "inset(0 0 100% 0)", y: 26, opacity: 0.25 },
          {
            clipPath: "inset(0 0 0% 0)",
            y: 0,
            opacity: 1,
            duration: 0.52,
            ease: "power3.out",
            clearProps: "transform,opacity,clipPath",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 96%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-process-connector",
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.7,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: ".gsap-process-grid",
              start: "top 95%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-process-step",
          { opacity: 0.2, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.48,
            stagger: 0.06,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: ".gsap-process-grid",
              start: "top 95%",
              once: true,
            },
          }
        );
      });

      // Desktop-only 1:1 stepped vertical cadence on stage copy only (keeps step circles locked on hairline)
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".gsap-process-copy-track").forEach((copy, i) => {
          const fromY = 8 + i * 10;
          const toY = -(4 + i * 6);
          gsap.fromTo(
            copy,
            { y: fromY },
            {
              y: toY,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            }
          );
        });
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="process"
      className="pt-20 pb-24 sm:py-24 md:py-36 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10 overflow-x-clip"
    >
      <div className="max-w-[1160px] mx-auto">
        {/* Quiet Micro-Label + Animated Hairline */}
        <div className="relative pb-4 flex items-center justify-between text-[13px] text-[var(--muted)]">
          <span className="gsap-process-head">How I work</span>
          <span className="gsap-process-head tabular-nums">04 stages</span>
          <div
            aria-hidden="true"
            className="gsap-process-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
          />
        </div>

        {/* Restrained Editorial Statement */}
        <div className="pt-10 sm:pt-14 pb-12 sm:pb-16 max-w-[680px]">
          <h2 className="gsap-process-title font-display text-[clamp(2rem,4.8vw,3.5rem)] leading-[1.06] tracking-[-0.025em] text-[var(--fg)]">
            From first conversation to dependable release.
          </h2>
        </div>

        {/* 4-Stage Architectural Timeline */}
        <div className="gsap-process-grid relative">
          {/* Desktop Horizontal Connecting Hairline passing behind Step Circles */}
          <div
            aria-hidden="true"
            className="gsap-process-connector hidden lg:block pointer-events-none absolute top-[22px] left-[22px] right-[22px] h-px bg-[var(--border)] origin-left"
          />

          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10 sm:gap-y-12">
            {PROCESS_STEPS.map((step) => (
              <li key={step.num}>
                <div className="gsap-process-step flex flex-col">
                  {/* Outlined Monochrome Step Marker — locked dead-center on the horizontal hairline */}
                  <div className="relative z-10 w-11 h-11 rounded-full border border-[var(--border-strong)] bg-[var(--bg)]/95 backdrop-blur-[2px] flex items-center justify-center mb-6">
                    <span className="font-mono text-[11px] tracking-[0.06em] text-[var(--fg)] tabular-nums">
                      {step.num}
                    </span>
                  </div>

                  <div className="gsap-process-copy-track will-change-transform">
                    <h3 className="font-display text-[24px] sm:text-[26px] leading-[1.12] tracking-[-0.02em] text-[var(--fg)] mb-3">
                      {step.title}
                    </h3>

                    <p className="text-[14px] leading-[1.7] text-[var(--muted)]">
                      {step.description}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
