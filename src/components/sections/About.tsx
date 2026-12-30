"use client";

import { useEffect, useRef, useState } from "react";
import { Layers, GitCommitHorizontal, Award, Calendar } from "lucide-react";
import ScrubHeading from "@/components/ui/ScrubHeading";

function AnimatedCounter({
  value,
  suffix = "",
}: {
  value: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState<number>(value);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || value <= 0) {
      setDisplay(value);
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || hasAnimatedRef.current) return;
        hasAnimatedRef.current = true;

        const duration = 900;
        const start = performance.now();

        const step = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          setDisplay(Math.round(eased * value));
          if (t < 1) requestAnimationFrame(step);
        };

        requestAnimationFrame(step);
        observer.disconnect();
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [value]);

  return (
    <span ref={ref} className="tabular-nums">
      {display.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}

export default function About({
  projectsCount = 8,
  contributionsCount = 0,
  certificatesCount = 0,
  affiliatesCount = 0,
}: {
  projectsCount?: number;
  contributionsCount?: number;
  certificatesCount?: number;
  affiliatesCount?: number;
}) {
  const leadRef = useRef<HTMLParagraphElement>(null);

  // Scroll-driven blur-to-sharp editorial statement reveal (generosomm.dev inspired)
  useEffect(() => {
    const el = leadRef.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.filter = "none";
      el.style.opacity = "1";
      return;
    }

    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.94;
      const end = vh * 0.48;
      const progress = Math.max(0, Math.min(1, (start - rect.top) / Math.max(1, start - end)));
      const blurPx = (1 - progress) * 6;
      const opacity = 0.35 + progress * 0.65;
      el.style.filter = blurPx > 0.1 ? `blur(${blurPx.toFixed(2)}px)` : "none";
      el.style.opacity = opacity.toFixed(3);
    };

    const onScroll = () => {
      if (rafId === null) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const kpis = [
    {
      label: "Shipped projects",
      sub: "Live builds & open source",
      value: Math.max(1, projectsCount),
      suffix: "",
      icon: Layers,
    },
    {
      label: "GitHub activity",
      sub: "Contributions, last 12 months",
      value: contributionsCount > 0 ? contributionsCount : 500,
      suffix: "+",
      icon: GitCommitHorizontal,
    },
    {
      label: "Verified credentials",
      sub: "Certifications & honors",
      value: Math.max(1, certificatesCount),
      suffix: "",
      icon: Award,
    },
    {
      label: affiliatesCount > 0 ? "Organizations" : "Years building",
      sub: affiliatesCount > 0 ? "Active & past affiliations" : "Web systems & interfaces",
      value: affiliatesCount > 0 ? affiliatesCount : 4,
      suffix: affiliatesCount > 0 ? "" : "+",
      icon: Calendar,
    },
  ];

  return (
    <section
      id="about"
      className="py-20 sm:py-28 md:py-32 px-5 sm:px-8 md:px-14 bg-transparent text-[var(--fg)] border-b border-[var(--border)] relative z-10 overflow-x-clip"
    >
      <div className="max-w-[1280px] mx-auto flex flex-col gap-16 sm:gap-20">
        {/* Top Split: About Heading Left + Blur-to-Sharp Editorial Statement Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-4 flex flex-col gap-3">
            <p className="editorial-kicker text-[var(--muted)]">02 · Profile</p>
            <ScrubHeading text="ABOUT" className="text-[clamp(2rem,4.4vw,3.75rem)]" />
          </div>

          <div className="lg:col-span-8 flex flex-col gap-7">
            <p
              ref={leadRef}
              className="font-display text-[clamp(1.35rem,2.7vw,2.2rem)] font-medium leading-[1.32] tracking-[-0.02em] text-[var(--fg)] will-change-[filter,opacity]"
            >
              I turn practical ideas into software people can rely on every day—combining clean
              full-stack architecture, deliberate interface craft, and thorough quality testing.
            </p>

            <p className="text-[15px] sm:text-[16px] leading-[1.75] text-[var(--muted)] max-w-[64ch]">
              Based in Digos City, Philippines. A BS in Information Technology student and working
              as a Student Assistant at Cor Jesu College. Meanwhile, building web platforms, POS
              workflows, booking systems, personal finance tools, and more.
            </p>

            <dl className="pt-6 border-t border-[var(--border)] grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-4">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--subtle)] mb-1">
                  Discipline
                </dt>
                <dd className="text-[14px] text-[var(--fg)]">Full-Stack &amp; UI/UX</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--subtle)] mb-1">
                  Institution
                </dt>
                <dd className="text-[14px] text-[var(--fg)]">Cor Jesu College</dd>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--subtle)] mb-1">
                  Location
                </dt>
                <dd className="text-[14px] text-[var(--fg)]">Digos City, PH</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Bottom 4-Column Track Record KPI Bento Grid (Hairline Grid + Count-Up Stats) */}
        <div>
          <div className="flex items-center justify-between gap-4 mb-5">
            <span className="editorial-kicker text-[var(--muted)]">Track Record</span>
            <span className="font-mono text-[11px] text-[var(--subtle)]">
              Live portfolio snapshot
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="relative rounded-2xl border border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--card-shadow)] studio-grid-bg p-5 sm:p-7 flex flex-col justify-between min-h-[168px] sm:min-h-[192px] group transition-colors overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                      {kpi.label}
                    </span>
                    <Icon
                      size={16}
                      strokeWidth={1.5}
                      className="text-[var(--subtle)] group-hover:text-[var(--fg)] transition-colors shrink-0"
                    />
                  </div>

                  <div className="mt-6">
                    <div className="font-display text-[clamp(2.1rem,4vw,3.4rem)] font-bold leading-none tracking-[-0.03em] text-[var(--fg)]">
                      <AnimatedCounter value={kpi.value} suffix={kpi.suffix} />
                    </div>
                    <p className="text-[12px] text-[var(--muted)] mt-2.5">{kpi.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
