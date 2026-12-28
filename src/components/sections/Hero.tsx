"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { jumpToSection } from "@/lib/smoothScroll";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const HERO_SOCIALS = [
  { name: "GitHub", href: "https://github.com/ZAndrie" },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/z-andrie-barraba-474428401/" },
  { name: "Instagram", href: "https://www.instagram.com/4ndr_eiiz/" },
  { name: "Wattpad", href: "https://www.wattpad.com/user/RexSkyler" },
];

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

export default function Hero({
  projectCount = 10,
  certificateCount = 9,
  affiliateCount = 6,
}: {
  projectCount?: number;
  certificateCount?: number;
  affiliateCount?: number;
}) {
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

  // Editorial curtain entrance + 1:1 scroll-locked depth separation (zero opacity fade on scroll)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        tl.fromTo(
          ".gsap-hero-reveal",
          { clipPath: "inset(0 0 100% 0)", y: 28, opacity: 0.2 },
          {
            clipPath: "inset(0 0 0% 0)",
            y: 0,
            opacity: 1,
            stagger: 0.06,
            duration: 0.65,
            clearProps: "transform,opacity,clipPath",
          }
        )
          .fromTo(
            ".gsap-hero-portrait-in",
            { y: 32, opacity: 0.15, scale: 0.97 },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              duration: 0.72,
              clearProps: "transform,opacity",
            },
            0.08
          )
          .fromTo(
            ".gsap-hero-stat-in",
            { opacity: 0, y: 16 },
            {
              opacity: 1,
              y: 0,
              stagger: 0.07,
              duration: 0.5,
              clearProps: "transform,opacity",
            },
            0.18
          )
          .fromTo(
            ".gsap-hero-footer-in",
            { opacity: 0, y: 12 },
            {
              opacity: 1,
              y: 0,
              duration: 0.45,
              clearProps: "transform,opacity",
            },
            0.28
          );
      });

      // Desktop-only 1:1 opposing depth drift on separate outer wrappers (keeps all ink 100% crisp)
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-hero-watermark",
          { x: 0 },
          {
            x: -70,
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
          ".gsap-hero-copy-plane",
          { y: 0 },
          {
            y: -48,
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
          ".gsap-hero-portrait-plane",
          { y: 0 },
          {
            y: -22,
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
          ".gsap-hero-stats-plane",
          { y: 0 },
          {
            y: -60,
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
    const radius = 140;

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
          const force = (1 - dist / radius) * 14;
          const tx = (dx / dist) * force;
          const ty = (dy / dist) * force;
          const rot = (dx / radius) * 5;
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

  const stats = [
    {
      value: `${String(Math.max(1, projectCount)).padStart(2, "0")}`,
      label: "Projects Shipped",
      href: "/#works",
      section: "works",
    },
    {
      value: `${String(Math.max(1, certificateCount)).padStart(2, "0")}`,
      label: "Verified Credentials",
      href: "/#certificates",
      section: "certificates",
    },
    {
      value: `${String(Math.max(1, affiliateCount)).padStart(2, "0")}`,
      label: "Leadership & Roles",
      href: "/#affiliates",
      section: "affiliates",
    },
  ];

  return (
    <section
      ref={containerRef}
      id="home"
      className="relative w-full min-h-[100svh] flex flex-col justify-between bg-transparent text-[var(--fg)] px-5 sm:px-6 md:px-14 pt-20 sm:pt-24 pb-6 sm:pb-8 select-none overflow-x-clip"
    >
      {/* Subtle Monumental Editorial Watermark drifting behind the Portrait */}
      <div
        aria-hidden="true"
        className="gsap-hero-watermark pointer-events-none select-none absolute inset-x-0 top-[14%] sm:top-[10%] flex justify-center overflow-hidden will-change-transform"
      >
        <span className="font-display italic whitespace-nowrap text-[clamp(5.5rem,21vw,19rem)] leading-[0.9] tracking-[-0.04em] text-[var(--fg)]/[0.045]">
          z. andrie.
        </span>
      </div>

      {/* Main Editorial 3-Zone Composition: Identity Left · Borderless Portrait Center · Status & Metrics Right */}
      <div className="relative z-10 w-full max-w-[1160px] mx-auto flex-1 flex flex-col justify-end pt-4 sm:pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-end">
          {/* LEFT: Greeting + Monumental Times New Roman Name + Role + Primary Actions */}
          <div className="gsap-hero-copy-plane lg:col-span-5 pb-2 lg:pb-10 space-y-5 will-change-transform order-2 lg:order-1">
            <div className="gsap-hero-reveal flex items-center gap-3 text-[15px] sm:text-[17px] text-[var(--muted)]">
              <span aria-hidden="true" className="w-8 h-px bg-[var(--border-strong)] inline-block" />
              <span className="font-display italic text-[var(--fg)]/85">Hello, I&apos;m</span>
            </div>

            <div className="gsap-hero-reveal">
              <h1
                ref={headingRef}
                aria-label="Z Andrie"
                className="font-display text-[clamp(3.1rem,8.4vw,6.2rem)] leading-[0.94] tracking-[-0.035em] text-[var(--fg)] cursor-default"
              >
                {Array.from("Z Andrie").map((char, idx) =>
                  char === " " ? (
                    <span key={idx} className="inline-block w-[0.24em]">
                      &nbsp;
                    </span>
                  ) : (
                    <span key={idx} className="magnetic-char">
                      {char}
                    </span>
                  )
                )}
              </h1>

              <p className="font-display italic text-[clamp(1.25rem,2.4vw,1.7rem)] leading-[1.2] tracking-[-0.015em] text-[var(--fg)]/80 mt-2">
                Full-Stack &amp; Creative Developer
              </p>
            </div>

            <p className="gsap-hero-reveal text-[14px] sm:text-[15px] leading-[1.72] text-[var(--muted)] max-w-[420px]">
              BSIT student &amp; builder from Digos City crafting fast web systems, editorial
              interfaces, and quality-tested software built to endure.
            </p>

            <div className="gsap-hero-reveal pt-1 flex flex-wrap items-center gap-4 sm:gap-5">
              <Link
                href="/#contact"
                onClick={(e) => handleJump(e, "contact")}
                data-magnetic
                className="pill-cta min-h-[46px] cursor-pointer"
              >
                Start a project
              </Link>

              <Link
                href="/#works"
                onClick={(e) => handleJump(e, "works")}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-[13px] text-[var(--fg)] border-b border-[var(--border-strong)] pb-0.5 hover:opacity-65 transition-opacity"
              >
                <span>Explore works</span>
                <span aria-hidden="true">↓</span>
              </Link>
            </div>
          </div>

          {/* CENTER: Seamless Borderless Monochrome Editorial Portrait Grounded on Hero Hairline */}
          <div className="gsap-hero-portrait-plane lg:col-span-4 flex justify-center items-end will-change-transform order-1 lg:order-2">
            <div className="gsap-hero-portrait-in relative w-full max-w-[270px] sm:max-w-[340px] lg:max-w-[400px]">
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
                sizes="(max-width: 640px) 270px, (max-width: 1024px) 340px, 400px"
                className="relative z-10 block w-full h-auto select-none pointer-events-none about-portrait-img"
              />
            </div>
          </div>

          {/* RIGHT: Crisp Monochrome Availability Badge + 3 Live Hairline Metrics */}
          <div className="gsap-hero-stats-plane lg:col-span-3 pb-4 lg:pb-10 flex flex-col items-start lg:items-stretch gap-5 will-change-transform order-3">
            {/* Crisp Monochrome Availability Pill */}
            <div className="gsap-hero-stat-in inline-flex items-center gap-2.5 self-start px-3.5 py-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg)]/75 backdrop-blur-sm text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--fg)]">
              <span className="relative inline-flex h-2 w-2 items-center justify-center shrink-0">
                <span
                  aria-hidden="true"
                  className="availability-pulse absolute inline-flex h-full w-full rounded-full bg-[var(--fg)]/50"
                />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--fg)]" />
              </span>
              <span>Available for work</span>
            </div>

            {/* 3 Hairline-Separated Live Editorial Counters */}
            <div className="w-full grid grid-cols-3 lg:grid-cols-1 gap-4 lg:gap-0 lg:divide-y divide-[var(--border)] border-t border-[var(--border)] pt-4 lg:pt-0">
              {stats.map((stat) => (
                <Link
                  key={stat.label}
                  href={stat.href}
                  onClick={(e) => handleJump(e, stat.section)}
                  className="gsap-hero-stat-in group lg:py-4 flex flex-col lg:flex-row lg:items-baseline lg:justify-between gap-1 lg:gap-4 transition-opacity hover:opacity-75"
                >
                  <span className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[0.95] tracking-[-0.03em] text-[var(--fg)] tabular-nums group-hover:italic transition-all">
                    {stat.value}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] lg:text-right leading-snug">
                    {stat.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Crisp Hero Footer Bar: Social Links · Scroll Cue · Live Local Clock */}
        <div className="gsap-hero-footer-in relative z-20 border-t border-[var(--border)] pt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-[12px]">
          {/* Direct Social Links */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {HERO_SOCIALS.map((social) => (
              <a
                key={social.name}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] inline-flex items-center gap-1 text-[var(--fg)]/80 hover:text-[var(--fg)] transition-colors"
              >
                <span>{social.name}</span>
                <span aria-hidden="true" className="text-[10px] opacity-60">
                  ↗
                </span>
              </a>
            ))}
          </div>

          {/* Center Scroll Hint */}
          <Link
            href="/#about"
            onClick={(e) => handleJump(e, "about")}
            className="hidden md:inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
          >
            <span aria-hidden="true">↓</span>
            <span>Scroll to explore</span>
          </Link>

          {/* Crisp Live Location & Philippine Standard Time */}
          <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.04em] text-[var(--fg)]/85 tabular-nums">
            <span className="uppercase">Digos City, PH</span>
            {localTime && (
              <>
                <span aria-hidden="true" className="opacity-40">
                  |
                </span>
                <time>{localTime}</time>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
