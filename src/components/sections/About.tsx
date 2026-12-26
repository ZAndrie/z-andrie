"use client";

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const PRACTICE_ROWS = [
  { label: "Frontend", items: "React, Next.js, TypeScript, Tailwind CSS" },
  { label: "Backend", items: "Node.js, Express, PHP, Laravel, PostgreSQL, MySQL" },
  { label: "Interface", items: "Typography, GSAP Motion, Design Systems, Figma" },
  { label: "Quality", items: "Manual & Functional QA, Cross-Browser Testing, Git" },
];

export default function About() {
  const containerRef = useRef<HTMLElement>(null);
  const counter1Ref = useRef<HTMLParagraphElement>(null);
  const counter2Ref = useRef<HTMLParagraphElement>(null);

  useGSAP(
    () => {
      const container = containerRef.current;
      if (!container) return;

      gsap.fromTo(
        ".gsap-about-reveal",
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.75,
          stagger: 0.09,
          ease: "power3.out",
          scrollTrigger: {
            trigger: container,
            start: "top 82%",
            once: true,
          },
        }
      );

      const c1 = counter1Ref.current;
      const c2 = counter2Ref.current;

      if (c1 && c2) {
        ScrollTrigger.create({
          trigger: c1,
          start: "top 90%",
          once: true,
          onEnter: () => {
            const obj = { years: 0, projects: 0 };
            gsap.to(obj, {
              years: 2,
              projects: 15,
              duration: 1.1,
              ease: "power2.out",
              onUpdate: () => {
                c1.innerText = `${Math.round(obj.years)}+`;
                c2.innerText = `${Math.round(obj.projects)}+`;
              },
              onComplete: () => {
                c1.innerText = "2+";
                c2.innerText = "15+";
              },
            });
          },
        });
      }
    },
    { scope: containerRef }
  );

  return (
    <section
      ref={containerRef}
      id="about"
      className="py-24 md:py-32 px-6 md:px-12 bg-[var(--bg)]/85 text-[var(--fg)] border-t border-[var(--border)] relative z-10"
    >
      <div className="max-w-[1440px] mx-auto">
        {/* Section Index Rule */}
        <div className="gsap-about-reveal flex items-center justify-between pb-5 mb-12 border-b border-[var(--border)] font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--muted)]">
          <span className="flex items-center gap-2.5">
            <span className="text-[var(--accent)]">01</span>
            <span>/</span>
            <span className="text-[var(--fg)]">About</span>
          </span>
          <span className="hidden sm:inline">Profile &amp; Practice</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Editorial Narrative & Quiet Metrics */}
          <div className="lg:col-span-7 flex flex-col gap-8">
            <h2 className="gsap-about-reveal font-display text-[38px] sm:text-[50px] md:text-[60px] leading-[0.98] tracking-[-0.02em] text-[var(--fg)]">
              Software built with structural clarity, restraint, and an eye for{" "}
              <span className="italic text-[var(--muted)]">motion.</span>
            </h2>

            <div className="gsap-about-reveal space-y-5 max-w-[600px] text-[15px] sm:text-[16px] leading-[1.78] text-[var(--muted)]">
              <p>
                I&apos;m <strong className="font-medium text-[var(--fg)]">Z Andrie</strong>, a
                developer and BSIT student based in{" "}
                <strong className="font-medium text-[var(--fg)]">Digos City, Philippines</strong>.
                I work at the overlap of full-stack engineering and visual design—building web
                software that stays fast, legible, and calm without unnecessary noise.
              </p>
              <p>
                My work spans university booking and inventory systems, healthcare tools, and
                thoughtfully paced web interfaces. Whether designing database workflows or tuning
                scroll interactions, I care about details that hold up in everyday use.
              </p>
            </div>

            {/* Hairline Metrics Strip */}
            <div className="gsap-about-reveal grid grid-cols-3 border-t border-b border-[var(--border)] divide-x divide-[var(--border)]">
              <div className="py-5 pr-4">
                <p
                  ref={counter1Ref}
                  className="font-display text-[38px] sm:text-[46px] leading-none text-[var(--fg)] tabular-nums"
                >
                  2+
                </p>
                <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--muted)] mt-2.5">
                  Years Building
                </p>
              </div>

              <div className="py-5 px-4 sm:px-6">
                <p
                  ref={counter2Ref}
                  className="font-display text-[38px] sm:text-[46px] leading-none text-[var(--fg)] tabular-nums"
                >
                  15+
                </p>
                <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--muted)] mt-2.5">
                  Shipped Projects
                </p>
              </div>

              <div className="py-5 pl-4 sm:pl-6">
                <p className="font-display text-[38px] sm:text-[46px] leading-none text-[var(--accent)]">
                  BSIT
                </p>
                <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--muted)] mt-2.5">
                  Cor Jesu College
                </p>
              </div>
            </div>

            {/* Direct Editorial Links */}
            <div className="gsap-about-reveal flex flex-wrap items-center gap-6 pt-1">
              <Link
                href="/#works"
                data-magnetic
                className="editorial-btn-solid px-6 py-3 font-mono text-[11px] tracking-[0.16em] uppercase inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Explore Selected Works</span>
                <span aria-hidden="true">↓</span>
              </Link>

              <Link
                href="/#contact"
                className="font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--muted)] hover:text-[var(--fg)] border-b border-[var(--border-strong)] hover:border-[var(--fg)] pb-0.5 transition-colors inline-flex items-center gap-1.5"
              >
                <span>Start a Conversation</span>
                <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Monograph Portrait Plate & Unboxed Technical Index */}
          <div className="gsap-about-reveal lg:col-span-5 flex flex-col gap-8">
            {/* Portrait Plate */}
            <div>
              <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5">
                <div className="relative w-full aspect-[4/3] overflow-hidden bg-[var(--bg-subtle)]">
                  <Image
                    src="/profile.png"
                    alt="Z Andrie — Software Engineer"
                    fill
                    priority
                    sizes="(max-width: 768px) 100vw, 480px"
                    className="object-cover object-center grayscale contrast-[1.06] hover:grayscale-0 hover:scale-[1.02] transition-all duration-700"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-2.5 font-mono text-[10px] tracking-[0.14em] uppercase text-[var(--muted)]">
                <span>Z. Andrie</span>
                <span>Digos City, PH</span>
              </div>
            </div>

            {/* Clean Hairline Technical Specification Table */}
            <div className="border-t border-[var(--border)]">
              <div className="py-3 font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--subtle)] border-b border-[var(--border)]">
                Core Stack
              </div>
              <dl className="divide-y divide-[var(--border)]">
                {PRACTICE_ROWS.map((row) => (
                  <div
                    key={row.label}
                    className="py-3.5 grid grid-cols-12 gap-3 items-baseline"
                  >
                    <dt className="col-span-4 font-mono text-[10px] tracking-[0.14em] uppercase text-[var(--muted)]">
                      {row.label}
                    </dt>
                    <dd className="col-span-8 text-[13px] text-[var(--fg)] leading-relaxed">
                      {row.items}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
