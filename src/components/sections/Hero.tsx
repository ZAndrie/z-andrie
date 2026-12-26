"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { scrollToTarget } from "@/lib/smoothScroll";

const MASTHEAD_GLYPHS = [
  { char: "Z", tilt: "-2.5deg" },
  { char: ".", tilt: "0deg" },
  { char: "\u00A0", tilt: "0deg", space: true },
  { char: "A", tilt: "1.8deg" },
  { char: "N", tilt: "-2deg" },
  { char: "D", tilt: "1.6deg" },
  { char: "R", tilt: "-1.8deg" },
  { char: "I", tilt: "2deg" },
  { char: "E", tilt: "-1.4deg" },
];

export default function Hero() {
  const containerRef = useRef<HTMLElement>(null);
  const [localTime, setLocalTime] = useState("—:— GMT+8");

  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Manila",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date());
        setLocalTime(`${formatted} GMT+8`);
      } catch {
        setLocalTime("GMT+8");
      }
    };
    updateClock();
    const id = setInterval(updateClock, 15000);
    return () => clearInterval(id);
  }, []);

  useGSAP(
    () => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".gsap-hero-meta", {
        opacity: 0,
        y: -8,
        duration: 0.45,
        clearProps: "transform,opacity",
      })
        .from(
          ".gsap-hero-glyph",
          {
            opacity: 0,
            y: 32,
            stagger: 0.032,
            duration: 0.7,
            clearProps: "transform,opacity",
          },
          "-=0.25"
        )
        .from(
          ".gsap-hero-col",
          {
            opacity: 0,
            y: 16,
            stagger: 0.08,
            duration: 0.65,
            clearProps: "transform,opacity",
          },
          "-=0.38"
        )
        .from(
          ".gsap-hero-footer",
          {
            opacity: 0,
            duration: 0.55,
            clearProps: "opacity",
          },
          "-=0.3"
        );
    },
    { scope: containerRef }
  );

  const handleJump = useCallback((e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      scrollToTarget(el, { duration: 0.75 });
      history.pushState(null, "", `/#${id}`);
    }
  }, []);

  return (
    <section
      ref={containerRef}
      id="home"
      className="relative w-full min-h-[100svh] flex flex-col justify-between pt-16 text-[var(--fg)] overflow-hidden z-10"
    >
      {/* ── TOP EDITORIAL DATELINE ── */}
      <div className="gsap-hero-meta w-full border-b border-[var(--border)]">
        <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 font-mono text-[10px] sm:text-[11px] tracking-[0.14em] uppercase text-[var(--muted)]">
          <span>Digos City, Philippines</span>
          <span className="tabular-nums">{localTime}</span>
          <span className="inline-flex items-center gap-2 text-[var(--fg)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--fg)]" />
            <span>Available for Work</span>
          </span>
        </div>
      </div>

      {/* ── MAIN MONUMENTAL TIMES NEW ROMAN STAGE ── */}
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 flex-1 flex flex-col justify-between py-10 md:py-14 gap-10">
        {/* Top-Right Quiet Monograph Issue Line */}
        <div className="gsap-hero-col flex items-center justify-between font-serif italic text-[15px] sm:text-[17px] text-[var(--muted)]">
          <span>Portfolio &amp; Engineering Archive</span>
          <span className="not-italic font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--subtle)]">
            Edition {new Date().getFullYear()}
          </span>
        </div>

        {/* Monumental Times New Roman Masthead */}
        <div className="w-full py-2 my-auto">
          <h1
            aria-label="Z. Andrie"
            className="font-display text-[clamp(3.6rem,13.5vw,12.5rem)] leading-[0.94] tracking-[-0.03em] text-[var(--fg)] uppercase select-none flex items-baseline justify-between"
          >
            {MASTHEAD_GLYPHS.map((item, idx) => (
              <span
                key={idx}
                className={`gsap-hero-glyph inline-block ${item.space ? "w-[0.18em]" : ""}`}
              >
                {item.space ? (
                  item.char
                ) : (
                  <span
                    style={{ ["--glyph-tilt" as string]: item.tilt }}
                    className="hero-glyph cursor-default"
                  >
                    {item.char}
                  </span>
                )}
              </span>
            ))}
          </h1>
        </div>

        {/* Asymmetric Editorial Colophon Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pt-8 border-t border-[var(--border)] items-end">
          {/* Statement */}
          <div className="gsap-hero-col md:col-span-6 lg:col-span-5">
            <p className="text-[16px] sm:text-[18px] leading-[1.6] text-[var(--muted)] max-w-[460px]">
              I design and engineer{" "}
              <span className="text-[var(--fg)]">fast, deliberate web applications</span>{" "}
              with an emphasis on clarity, typography, and thoughtful motion.
            </p>
          </div>

          {/* Focus Index */}
          <div className="gsap-hero-col md:col-span-3 lg:col-span-4 md:border-l md:border-[var(--border)] md:pl-8">
            <span className="block font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--subtle)] mb-2">
              Practice
            </span>
            <p className="font-serif text-[17px] leading-[1.55] text-[var(--fg)]">
              Full-Stack Systems, Interface Craft{" "}
              <span className="italic text-[var(--muted)]">&amp;</span> Quality Assurance
            </p>
          </div>

          {/* Actions */}
          <div className="gsap-hero-col md:col-span-3 flex flex-wrap md:justify-end items-center gap-3">
            <Link
              href="/#works"
              onClick={(e) => handleJump(e, "works")}
              data-magnetic
              className="editorial-btn-solid px-5 py-2.5 font-mono text-[10px] tracking-[0.18em] uppercase inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Selected Works</span>
              <span aria-hidden="true">↓</span>
            </Link>

            <Link
              href="/#contact"
              onClick={(e) => handleJump(e, "contact")}
              className="editorial-pill px-5 py-2.5 font-mono text-[10px] tracking-[0.18em] uppercase inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Contact</span>
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── BOTTOM ROLE & SCROLL BAR ── */}
      <div className="gsap-hero-footer w-full border-t border-[var(--border)]">
        <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-4 flex items-center justify-between gap-4">
          <p className="font-display text-[22px] sm:text-[28px] md:text-[32px] leading-none text-[var(--fg)] tracking-[-0.02em]">
            Full-Stack Engineer <span className="italic text-[var(--muted)]">&amp;</span>{" "}
            Creative Developer
          </p>

          <Link
            href="/#about"
            onClick={(e) => handleJump(e, "about")}
            className="inline-flex items-center gap-3 font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
          >
            <span>Scroll</span>
            <span className="block w-[1px] h-5 bg-[var(--border-strong)] relative overflow-hidden">
              <span className="block w-full h-2.5 bg-[var(--fg)] animate-pulse" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
