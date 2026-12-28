"use client";

import { useState, useRef, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { jumpToSection } from "@/lib/smoothScroll";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export type ResumeItem = {
  id: string;
  year?: string;
  title: string;
  subtitle?: string;
  category?: "skills" | "education" | "experience" | string;
  institution?: string;
  roleType?: string;
  bullets?: string[];
  achievements?: string[];
  spotlightWord?: string;
  percentage?: string;
  discipline?: string;
  desc?: string;
  tags?: string[];
  order?: number;
};

interface ServiceItem {
  id: string;
  num: string;
  title: string;
  summary: string;
  deliverables: string[];
  tools: string[];
}

const CORE_SERVICES: ServiceItem[] = [
  {
    id: "svc-fullstack",
    num: "01",
    title: "Custom full-stack web applications",
    summary:
      "End-to-end web platforms built for speed, reliability, and clean maintainability — from structured database models and secure APIs to responsive frontends.",
    deliverables: [
      "Production-ready Next.js, React, or Laravel application",
      "Clean authentication, role-based access, and admin workflows",
      "Responsive layout verified across desktop, tablet, and mobile",
    ],
    tools: ["Next.js", "React", "TypeScript", "Laravel", "PHP", "MySQL"],
  },
  {
    id: "svc-uiux",
    num: "02",
    title: "UI / UX & editorial interface design",
    summary:
      "Calm, human-centered digital interfaces shaped around clear typography, deliberate spacing, and effortless navigation — never bloated templates.",
    deliverables: [
      "Figma wireframes, interactive prototypes, and component specs",
      "Cohesive light & dark monochrome or brand-aligned design system",
      "Accessibility-checked contrast, hierarchy, and touch targets",
    ],
    tools: ["Figma", "Design Systems", "Typography", "Responsive UX"],
  },
  {
    id: "svc-motion",
    num: "03",
    title: "Interactive motion & frontend engineering",
    summary:
      "Tactile, frame-locked scroll choreography and micro-interactions that give web pages real presence without slowing them down or distracting from content.",
    deliverables: [
      "1:1 scroll-linked animations and smooth section transitions",
      "Zero-jank GPU transforms with full reduced-motion fallbacks",
      "Performance-tuned assets and clean semantic markup",
    ],
    tools: ["GSAP", "ScrollTrigger", "Lenis", "Tailwind CSS"],
  },
  {
    id: "svc-backend",
    num: "04",
    title: "Database design & backend architecture",
    summary:
      "Well-normalized relational schemas, resilient API endpoints, and practical Git-backed or database-driven content pipelines tailored to real operational needs.",
    deliverables: [
      "Relational schema design for booking, inventory, or CMS workflows",
      "Validated REST / Server Action endpoints with rate & input guards",
      "Clear documentation for handover and future expansion",
    ],
    tools: ["PostgreSQL", "MySQL", "Node.js", "REST APIs", "Git"],
  },
  {
    id: "svc-qa",
    num: "05",
    title: "Quality assurance & functional testing",
    summary:
      "Structured testing across critical user flows, edge cases, and viewports so releases feel dependable from day one.",
    deliverables: [
      "Structured test matrices covering core flows and failure states",
      "Cross-browser & mobile responsiveness verification reports",
      "Pre-launch regression checks and bug reproduction documentation",
    ],
    tools: ["Manual QA", "Test Matrices", "Regression Audits", "DevTools"],
  },
  {
    id: "svc-consult",
    num: "06",
    title: "System redesign, security & consultation",
    summary:
      "Focused audits and thoughtful upgrades for existing sites — tightening security posture, cleaning up layout issues, and modernizing legacy interfaces.",
    deliverables: [
      "Codebase & security hygiene review (auth, headers, sanitization)",
      "UI modernization preserving existing content and data pipelines",
      "Practical roadmap for performance and long-term maintainability",
    ],
    tools: ["Security Hardening", "Refactoring", "Vercel", "Performance"],
  },
];

const DEFAULT_MILESTONES: ResumeItem[] = [
  {
    id: "exp-7",
    category: "education",
    title: "BS Information Technology",
    subtitle: "Cor Jesu College · Software & Full-Stack Systems",
    year: "2023 — 2027",
    roleType: "Education",
    bullets: [
      "Focusing on software engineering foundations, relational database design, and modern full-stack web architecture.",
    ],
  },
  {
    id: "exp-10",
    category: "experience",
    title: "IT Lab Student Assistant",
    subtitle: "Cor Jesu College · Computing Facilities & Technical Support",
    year: "2023 — 2027",
    roleType: "Experience",
    bullets: [
      "Maintaining university computer laboratories, tracking hardware inventory, and helping students resolve day-to-day system issues.",
    ],
  },
  {
    id: "exp-8",
    category: "education",
    title: "Senior High School — TVL / ICT",
    subtitle: "Cor Jesu College · Information & Communications Technology",
    year: "2021 — 2023",
    roleType: "Education",
    bullets: [
      "Completed the technical-vocational ICT track with foundational training in programming, web technologies, and systems servicing.",
    ],
  },
  {
    id: "exp-9",
    category: "education",
    title: "Junior High School",
    subtitle: "Digos City National High School",
    year: "2017 — 2021",
    roleType: "Education",
    bullets: [
      "Completed secondary education with active participation in computer science and digital media electives.",
    ],
  },
];

export default function Expertise({ initialItems = [] }: { initialItems?: ResumeItem[] }) {
  const rawEdu = initialItems.filter((i) => i.category === "education");
  const rawExp = initialItems.filter((i) => i.category === "experience");

  const milestones: ResumeItem[] =
    rawEdu.length + rawExp.length > 0 ? [...rawEdu, ...rawExp] : DEFAULT_MILESTONES;

  const [openServiceId, setOpenServiceId] = useState<string | null>(CORE_SERVICES[0].id);
  const [showAllMilestones, setShowAllMilestones] = useState(false);

  const skillsSectionRef = useRef<HTMLElement>(null);
  const expertiseSectionRef = useRef<HTMLElement>(null);

  const visibleMilestones = showAllMilestones ? milestones : milestones.slice(0, 4);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(id);
  }, [showAllMilestones, openServiceId]);

  // Scroll choreography for Services ("What I do" 01–06 accordion)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-skills-rule",
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.55,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: skillsSectionRef.current,
              start: "top 98%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-skills-head",
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.42,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: skillsSectionRef.current,
              start: "top 98%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-service-row",
          { opacity: 0.2, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.46,
            stagger: 0.05,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: ".gsap-services-list",
              start: "top 96%",
              once: true,
            },
          }
        );
      });
    },
    { scope: skillsSectionRef }
  );

  // Sculptural curtain reveals + 1:1 opposing parallax for Education & Experience
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-exp-rule",
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.55,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: expertiseSectionRef.current,
              start: "top 98%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-exp-head",
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.42,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: expertiseSectionRef.current,
              start: "top 98%",
              once: true,
            },
          }
        );

        gsap.utils.toArray<HTMLElement>(".gsap-exp-row").forEach((row) => {
          const title = row.querySelector<HTMLElement>(".gsap-row-title");
          const meta = row.querySelector<HTMLElement>(".gsap-row-meta");
          const num = row.querySelector<HTMLElement>(".gsap-num-reveal");
          const rule = row.querySelector<HTMLElement>(".gsap-row-rule");

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: row,
              start: "top 98%",
              once: true,
            },
          });

          if (num) {
            tl.fromTo(
              num,
              { opacity: 0.2, y: 18, scale: 0.95 },
              {
                opacity: 1,
                y: 0,
                scale: 1,
                duration: 0.48,
                ease: "power3.out",
                clearProps: "transform,opacity",
              },
              0
            );
          }

          if (title) {
            tl.fromTo(
              title,
              { clipPath: "inset(0 0 100% 0)", y: 28, opacity: 0.25 },
              {
                clipPath: "inset(0 0 0% 0)",
                y: 0,
                opacity: 1,
                duration: 0.52,
                ease: "power3.out",
                clearProps: "transform,opacity,clipPath",
              },
              0.02
            );
          }

          if (meta) {
            tl.fromTo(
              meta,
              { opacity: 0, y: 12 },
              {
                opacity: 1,
                y: 0,
                duration: 0.45,
                ease: "power3.out",
                clearProps: "transform,opacity",
              },
              0.06
            );
          }

          if (rule) {
            tl.fromTo(
              rule,
              { scaleX: 0 },
              {
                scaleX: 1,
                duration: 0.55,
                ease: "power3.out",
                clearProps: "transform",
              },
              0.03
            );
          }
        });
      });

      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".gsap-exp-row").forEach((row, idx) => {
          const isEven = idx % 2 === 0;
          const numTrack = row.querySelector<HTMLElement>(".gsap-num-track");
          const titleTrack = row.querySelector<HTMLElement>(".gsap-title-track");

          if (numTrack) {
            gsap.fromTo(
              numTrack,
              { x: isEven ? -24 : 24 },
              {
                x: isEven ? 20 : -20,
                ease: "none",
                scrollTrigger: {
                  trigger: row,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: true,
                },
              }
            );
          }

          if (titleTrack) {
            gsap.fromTo(
              titleTrack,
              { x: isEven ? 18 : -18 },
              {
                x: isEven ? -14 : 14,
                ease: "none",
                scrollTrigger: {
                  trigger: row,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: true,
                },
              }
            );
          }
        });
      });
    },
    { scope: expertiseSectionRef, dependencies: [milestones.length] }
  );

  // Smoothly reveal newly expanded milestone rows without re-fading rows 01–04
  useGSAP(
    () => {
      if (!showAllMilestones) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const extraRows = gsap.utils.toArray<HTMLElement>(".gsap-exp-row").slice(4);
        extraRows.forEach((row, i) => {
          const inner = row.querySelector<HTMLElement>(".gsap-row-inner");
          const rule = row.querySelector<HTMLElement>(".gsap-row-rule");
          if (inner) {
            gsap.fromTo(
              inner,
              { opacity: 0, y: 20 },
              {
                opacity: 1,
                y: 0,
                duration: 0.45,
                delay: i * 0.04,
                ease: "power3.out",
                clearProps: "transform,opacity",
              }
            );
          }
          if (rule) {
            gsap.fromTo(
              rule,
              { scaleX: 0 },
              {
                scaleX: 1,
                duration: 0.5,
                delay: i * 0.04,
                ease: "power3.out",
                clearProps: "transform",
              }
            );
          }
        });
      });
    },
    { scope: expertiseSectionRef, dependencies: [showAllMilestones] }
  );

  return (
    <>
      {/* ── SECTION 1: EXPANDABLE "WHAT I DO / SERVICES" NUMBERED ACCORDION (01–06) ── */}
      <section
        ref={skillsSectionRef}
        id="skills"
        className="pt-20 pb-16 sm:py-24 md:py-32 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10 overflow-x-clip"
      >
        <div className="max-w-[1160px] mx-auto">
          <div className="relative pb-4 flex items-center justify-between text-[13px] text-[var(--muted)]">
            <span className="gsap-skills-head">What I do</span>
            <span className="gsap-skills-head tabular-nums">06 services</span>
            <div
              aria-hidden="true"
              className="gsap-skills-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
            />
          </div>

          <div className="pt-8 sm:pt-10 pb-8 sm:pb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <h2 className="gsap-skills-head font-display text-[clamp(2.1rem,5vw,3.6rem)] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
              Services &amp; craft.
            </h2>
            <p className="gsap-skills-head text-[13px] text-[var(--muted)] max-w-[340px]">
              Select any capability to review deliverables and technical scope.
            </p>
          </div>

          {/* 01–06 Hairline Interactive Accordion */}
          <div className="gsap-services-list border-t border-[var(--border)] divide-y divide-[var(--border)]">
            {CORE_SERVICES.map((svc) => {
              const isOpen = openServiceId === svc.id;
              return (
                <div key={svc.id} className="gsap-service-row">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenServiceId((curr) => (curr === svc.id ? null : svc.id))}
                    className="group w-full py-6 sm:py-7 flex items-center justify-between gap-4 sm:gap-8 text-left cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--fg)]"
                  >
                    <div className="flex items-baseline gap-5 sm:gap-10 min-w-0">
                      <span className="font-mono text-[12px] text-[var(--muted)] tabular-nums shrink-0">
                        {svc.num}
                      </span>
                      <h3
                        className={`font-display text-[clamp(1.45rem,3.4vw,2.45rem)] leading-[1.12] tracking-[-0.02em] text-[var(--fg)] transition-all ${
                          isOpen ? "italic" : "group-hover:italic"
                        }`}
                      >
                        {svc.title}
                      </h3>
                    </div>

                    <span
                      aria-hidden="true"
                      className={`w-10 h-10 rounded-full border flex items-center justify-center text-[18px] font-light leading-none shrink-0 transition-all duration-300 ${
                        isOpen
                          ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] border-[var(--inverse-bg)] rotate-45"
                          : "border-[var(--border-strong)] text-[var(--fg)] group-hover:border-[var(--fg)] rotate-0"
                      }`}
                    >
                      +
                    </span>
                  </button>

                  {/* Smooth CSS Grid Accordion Panel */}
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="pb-8 pt-1 pl-0 sm:pl-[calc(2.5rem+24px)] grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">
                        <div className="lg:col-span-6 space-y-4">
                          <p className="text-[14px] sm:text-[15px] leading-[1.75] text-[var(--fg)]/85">
                            {svc.summary}
                          </p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            {svc.tools.map((tool) => (
                              <span
                                key={tool}
                                className="px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--bg)]/55 font-mono text-[11px] text-[var(--muted)]"
                              >
                                {tool}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="lg:col-span-6 flex flex-col justify-between gap-5">
                          <div>
                            <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)] mb-2.5">
                              What you get
                            </span>
                            <ul className="space-y-2 text-[13px] sm:text-[14px] text-[var(--muted)]">
                              {svc.deliverables.map((line) => (
                                <li key={line} className="flex items-start gap-2.5">
                                  <span aria-hidden="true" className="text-[var(--fg)] mt-0.5">
                                    —
                                  </span>
                                  <span>{line}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div>
                            <a
                              href="/#contact"
                              onClick={(e) => {
                                e.preventDefault();
                                jumpToSection("contact", 0.85);
                              }}
                              className="min-h-[40px] inline-flex items-center gap-1.5 text-[13px] text-[var(--fg)] border-b border-[var(--border-strong)] pb-0.5 hover:opacity-65 transition-opacity"
                            >
                              <span>Request this service</span>
                              <span aria-hidden="true">↗</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── SECTION 2: ALTERNATING EDITORIAL ROWS FOR EDUCATION & EXPERIENCE ── */}
      <section
        ref={expertiseSectionRef}
        id="expertise"
        className="pt-20 pb-16 sm:py-24 md:py-36 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10 overflow-x-clip"
      >
        <div className="max-w-[1160px] mx-auto">
          {/* Quiet Micro-Label + Animated Hairline */}
          <div className="relative pb-4 flex items-center justify-between text-[13px] text-[var(--muted)]">
            <span className="gsap-exp-head">Education &amp; experience</span>
            <span className="gsap-exp-head tabular-nums">
              {String(milestones.length).padStart(2, "0")}{" "}
              {milestones.length === 1 ? "record" : "records"}
            </span>
            <div
              aria-hidden="true"
              className="gsap-exp-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
            />
          </div>

          {/* Alternating Full-Width Editorial Rows */}
          <div className="work-list">
            {visibleMilestones.map((item, idx) => {
              const num = String(idx + 1).padStart(2, "0");
              const isEven = idx % 2 === 0;
              const roleLabel =
                item.roleType ||
                (item.category === "experience" ? "Work Experience" : "Education");
              const institution = item.subtitle || item.institution || "";
              const highlights =
                item.achievements && item.achievements.length > 0
                  ? item.achievements
                  : item.bullets && item.bullets.length > 0
                  ? item.bullets
                  : item.desc
                  ? [item.desc]
                  : [];

              return (
                <article
                  key={item.id || idx}
                  className="gsap-exp-row work-row group relative py-7 sm:py-12 md:py-14 transition-opacity duration-300"
                >
                  <div
                    className={`gsap-row-inner flex items-baseline justify-between gap-4 sm:gap-6 flex-row ${
                      isEven ? "sm:flex-row" : "sm:flex-row-reverse"
                    }`}
                  >
                    {/* Giant Hollow Outlined Times New Roman Numeral */}
                    <span className="gsap-num-track shrink-0 select-none will-change-transform">
                      <span className="gsap-num-reveal num-outline block text-[clamp(2.25rem,8.5vw,7.4rem)] leading-[0.88] tracking-[-0.03em]">
                        {num}
                      </span>
                    </span>

                    {/* Giant Solid Times New Roman Milestone Title & Details */}
                    <div
                      className={`gsap-title-track min-w-0 flex-1 text-right will-change-transform ${
                        isEven ? "sm:text-right" : "sm:text-left"
                      }`}
                    >
                      <h3 className="gsap-row-title font-display text-[clamp(1.65rem,5.4vw,4.5rem)] leading-[1.04] sm:leading-[0.98] tracking-[-0.03em] text-[var(--fg)] break-words group-hover:italic transition-all">
                        {item.title}
                      </h3>

                      <div className="gsap-row-meta">
                        <p className="text-[13px] sm:text-[14px] text-[var(--muted)] mt-2.5 text-pretty">
                          {institution && (
                            <span className="text-[var(--fg)]/80 font-medium">{institution}</span>
                          )}
                          {institution && item.year && " — "}
                          {item.year && (
                            <span className="tabular-nums whitespace-nowrap">{item.year}</span>
                          )}
                          {(institution || item.year) && roleLabel && " · "}
                          {roleLabel && <span>{roleLabel}</span>}
                        </p>

                        {highlights.length > 0 && (
                          <p
                            className={`text-[13px] leading-[1.65] text-[var(--muted)]/90 mt-2 max-w-[620px] line-clamp-2 ${
                              isEven ? "ml-auto" : "ml-auto sm:ml-0"
                            }`}
                          >
                            {highlights.join(" · ")}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Drawing Row Hairline */}
                  <div
                    aria-hidden="true"
                    className="gsap-row-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
                  />
                </article>
              );
            })}
          </div>

          {milestones.length > 4 && (
            <div className="pt-12 sm:pt-14 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAllMilestones((prev) => !prev)}
                data-magnetic
                className="pill-cta min-h-[46px] cursor-pointer"
              >
                {showAllMilestones
                  ? "Show fewer records"
                  : `All records (${milestones.length})`}
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
