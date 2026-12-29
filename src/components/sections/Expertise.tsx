"use client";

import { useState, useRef, useEffect, useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Pagination from "@/components/ui/Pagination";
import { anchorSectionOnPageChange, getLenis } from "@/lib/smoothScroll";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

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

interface SkillPillar {
  id: string;
  title: string;
  desc: string;
  tools: string;
}

const FALLBACK_SKILLS: SkillPillar[] = [
  {
    id: "skill-ui",
    title: "UI/UX Design",
    desc: "Clear visual hierarchies, responsive layouts, and thoughtful Figma prototypes shaped around real usability rather than visual clutter.",
    tools: "Figma · Design Systems · Typography · Prototyping",
  },
  {
    id: "skill-dev",
    title: "Full-Stack Development",
    desc: "Fast, maintainable web applications from relational databases and server APIs to smooth client-side motion.",
    tools: "React · Next.js · TypeScript · Laravel · PostgreSQL",
  },
  {
    id: "skill-qa",
    title: "Quality Assurance",
    desc: "Structured functional testing, test matrices, and cross-browser audits that keep every release dependable in everyday use.",
    tools: "Manual QA · Test Matrices · Regression Audits",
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

function enrichSkillDescription(item: ResumeItem): SkillPillar {
  const title = item.title || "Practice";
  const lower = title.toLowerCase();

  let desc = item.desc || item.subtitle || "";
  if (!desc) {
    if (lower.includes("qa") || lower.includes("quality") || lower.includes("test")) {
      desc =
        "Structured functional, responsive, and cross-browser testing to catch edge cases before release and keep builds reliable.";
    } else if (lower.includes("ui") || lower.includes("ux") || lower.includes("design")) {
      desc =
        "Individual interfaces with clear concepts, deliberate typography, and calm interaction systems designed in Figma.";
    } else {
      desc =
        "End-to-end engineering across modern frontend frameworks, clean APIs, and structured relational databases.";
    }
  }

  let tools =
    item.tags && item.tags.length > 0
      ? item.tags.join(" · ")
      : item.subtitle && item.subtitle.includes(",")
      ? item.subtitle
          .split(",")
          .map((s) => s.trim())
          .join(" · ")
      : "";

  if (!tools) {
    if (lower.includes("qa") || lower.includes("quality") || lower.includes("test")) {
      tools = "Manual QA · Test Matrices · Cross-Browser Audits";
    } else if (lower.includes("ui") || lower.includes("ux") || lower.includes("design")) {
      tools = "Figma · Design Systems · Interaction Flows";
    } else {
      tools = "React · Next.js · TypeScript · Laravel";
    }
  }

  return { id: item.id || title, title, desc, tools };
}

export default function Expertise({ initialItems = [] }: { initialItems?: ResumeItem[] }) {
  const rawSkills = initialItems.filter((i) => !i.category || i.category === "skills");
  const rawEdu = initialItems.filter((i) => i.category === "education");
  const rawExp = initialItems.filter((i) => i.category === "experience");

  // Build 3 balanced columns for the horizontal expanding accordion
  const mappedSkills: SkillPillar[] = rawSkills.map(enrichSkillDescription);
  if (mappedSkills.length < 3) {
    for (const fallback of FALLBACK_SKILLS) {
      if (mappedSkills.length >= 3) break;
      const exists = mappedSkills.some((s) =>
        s.title.toLowerCase().includes(fallback.title.toLowerCase().split(" ")[0])
      );
      if (!exists) mappedSkills.push(fallback);
    }
  }
  const pillars = mappedSkills.slice(0, 3);

  const milestones: ResumeItem[] =
    rawEdu.length + rawExp.length > 0 ? [...rawEdu, ...rawExp] : DEFAULT_MILESTONES;

  const [activeSkill, setActiveSkill] = useState(0);
  const [milestonePage, setMilestonePage] = useState(1);

  const skillsSectionRef = useRef<HTMLElement>(null);
  const expertiseSectionRef = useRef<HTMLElement>(null);
  const hasPaginatedMilestonesRef = useRef(false);

  const milestonesPerPage = 4;
  const totalMilestonePages = Math.max(1, Math.ceil(milestones.length / milestonesPerPage));
  const safeMilestonePage = Math.min(milestonePage, totalMilestonePages);
  const milestoneStartIdx = (safeMilestonePage - 1) * milestonesPerPage;
  const visibleMilestones = milestones.slice(
    milestoneStartIdx,
    milestoneStartIdx + milestonesPerPage
  );

  useIsomorphicLayoutEffect(() => {
    if (!hasPaginatedMilestonesRef.current) return;
    anchorSectionOnPageChange(expertiseSectionRef.current, "expertise");
  }, [safeMilestonePage]);

  useEffect(() => {
    if (!hasPaginatedMilestonesRef.current) return;
    const timer = window.setTimeout(() => {
      getLenis()?.resize();
      ScrollTrigger.refresh();
    }, 240);
    return () => window.clearTimeout(timer);
  }, [safeMilestonePage]);

  // Scroll choreography for Skills ("How I can help")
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
          ".gsap-skill-title",
          { clipPath: "inset(0 0 100% 0)", y: 24, opacity: 0.25 },
          {
            clipPath: "inset(0 0 0% 0)",
            y: 0,
            opacity: 1,
            duration: 0.52,
            stagger: 0.06,
            ease: "power3.out",
            clearProps: "transform,opacity,clipPath",
            scrollTrigger: {
              trigger: skillsSectionRef.current,
              start: "top 96%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-skill-pillar",
          { opacity: 0.2, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            stagger: 0.06,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: skillsSectionRef.current,
              start: "top 96%",
              once: true,
            },
          }
        );
      });

      // Desktop-only 1:1 scroll-locked stepped vertical cascade across the 3 skill columns
      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        const tracks = gsap.utils.toArray<HTMLElement>(".gsap-skill-track");
        tracks.forEach((track, i) => {
          const fromY = 14 + i * 18;
          const toY = -(10 + i * 12);
          gsap.fromTo(
            track,
            { y: fromY },
            {
              y: toY,
              ease: "none",
              scrollTrigger: {
                trigger: skillsSectionRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            }
          );
        });
      });
    },
    { scope: skillsSectionRef }
  );

  // Sculptural curtain reveals + damped opposing parallax for Education & Experience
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

  // Smoothly reveal paginated milestone rows and re-bind opposing parallax
  useGSAP(
    () => {
      if (!hasPaginatedMilestonesRef.current) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".gsap-exp-row").forEach((row, i) => {
          const inner = row.querySelector<HTMLElement>(".gsap-row-inner");
          const rule = row.querySelector<HTMLElement>(".gsap-row-rule");
          if (inner) {
            gsap.fromTo(
              inner,
              { opacity: 0.72, y: 8 },
              {
                opacity: 1,
                y: 0,
                duration: 0.22,
                delay: i * 0.02,
                ease: "power2.out",
                clearProps: "transform,opacity",
              }
            );
          }
          if (rule) {
            gsap.fromTo(
              rule,
              { scaleX: 0.35 },
              {
                scaleX: 1,
                duration: 0.24,
                delay: i * 0.02,
                ease: "power2.out",
                clearProps: "transform",
              }
            );
          }
        });
      });

      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".gsap-exp-row").forEach((row, idx) => {
          const isEven = (milestoneStartIdx + idx) % 2 === 0;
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
    { scope: expertiseSectionRef, dependencies: [safeMilestonePage] }
  );

  // Dynamic horizontal accordion grid template (`2fr 1fr 1fr`, `1fr 2fr 1fr`, `1fr 1fr 2fr`)
  const gridCols = pillars
    .map((_, idx) => (idx === activeSkill ? "2fr" : "1fr"))
    .join(" ");

  return (
    <>
      {/* ── SECTION 1: HORIZONTAL EXPANDING SKILLS ACCORDION ── */}
      <section
        ref={skillsSectionRef}
        id="skills"
        className="pt-24 pb-16 sm:py-24 md:py-36 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10 overflow-x-clip"
      >
        <div className="max-w-[1160px] mx-auto">
          <div className="relative pb-3.5 mb-10 sm:mb-12 flex items-baseline justify-between gap-4 text-[var(--muted)]">
            <span className="gsap-skills-head editorial-kicker">03 · Practice</span>
            <span className="gsap-skills-head font-display italic text-[15px] hidden sm:inline">
              How I can help
            </span>
            <div
              aria-hidden="true"
              className="gsap-skills-rule pointer-events-none absolute bottom-0 inset-x-0 editorial-rule-double origin-left"
            />
          </div>

          <div
            className="services-accordion flex flex-col md:grid divide-y md:divide-y-0 md:divide-x divide-[var(--border)] md:min-h-[360px]"
            style={{ gridTemplateColumns: gridCols }}
          >
            {pillars.map((pillar, idx) => {
              const isActive = idx === activeSkill;
              return (
                <div
                  key={pillar.id}
                  onMouseEnter={() => setActiveSkill(idx)}
                  onClick={() => setActiveSkill(idx)}
                  className={`gsap-skill-track py-8 md:py-6 cursor-pointer will-change-transform ${
                    idx === 0 ? "md:pr-10" : idx === pillars.length - 1 ? "md:pl-10" : "md:px-10"
                  }`}
                >
                  <div className="gsap-skill-pillar h-full flex flex-col justify-between transition-opacity duration-300">
                    <div>
                      <span className="block font-display italic text-[22px] text-[var(--muted)] mb-8 md:mb-12 tabular-nums">
                        0{idx + 1}.
                      </span>

                      <h3 className="gsap-skill-title font-display text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.025em] text-[var(--fg)] mb-6">
                        {pillar.title}
                      </h3>

                      <div
                        className={`transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isActive
                            ? "opacity-100 translate-y-0 max-h-[260px]"
                            : "opacity-100 md:opacity-0 md:translate-y-2 md:max-h-0 md:overflow-hidden"
                        }`}
                      >
                        <p className="text-[15px] sm:text-[16px] leading-[1.72] text-[var(--fg)]/85 max-w-[420px]">
                          {pillar.desc}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`pt-5 mt-6 border-t border-[var(--border)]/70 editorial-kicker text-[10px] text-[var(--muted)] transition-opacity duration-500 ${
                        isActive ? "opacity-100" : "opacity-80 md:opacity-0"
                      }`}
                    >
                      {pillar.tools}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── SECTION 2: ALTERNATING EDITORIAL ROWS FOR EDUCATION & EXPERIENCE (MATCHING WORKS) ── */}
      <section
        ref={expertiseSectionRef}
        id="expertise"
        className="pt-24 pb-16 sm:py-24 md:py-36 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10 overflow-x-clip"
      >
        <div className="max-w-[1160px] mx-auto">
          {/* Editorial Chapter Folio Header */}
          <div className="relative pb-3.5 flex items-baseline justify-between gap-4 text-[var(--muted)]">
            <span className="gsap-exp-head editorial-kicker">
              04 · Education &amp; Experience
            </span>
            <span className="gsap-exp-head editorial-kicker">
              {String(milestones.length).padStart(2, "0")}{" "}
              {milestones.length === 1 ? "record" : "records"}
            </span>
            <div
              aria-hidden="true"
              className="gsap-exp-rule pointer-events-none absolute bottom-0 inset-x-0 editorial-rule-double origin-left"
            />
          </div>

          {/* Alternating Full-Width Editorial Rows matching Works */}
          <div className="work-list">
            {visibleMilestones.map((item, idx) => {
              const globalIdx = milestoneStartIdx + idx;
              const num = String(globalIdx + 1).padStart(2, "0");
              const isEven = globalIdx % 2 === 0;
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
                            <span className="text-[var(--fg)]/85 font-medium">{institution}</span>
                          )}
                          {institution && item.year && " — "}
                          {item.year && (
                            <span className="font-mono text-[11px] uppercase tracking-[0.1em] tabular-nums whitespace-nowrap">
                              {item.year}
                            </span>
                          )}
                          {(institution || item.year) && roleLabel && " · "}
                          {roleLabel && (
                            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--subtle)]">
                              {roleLabel}
                            </span>
                          )}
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

          <Pagination
            currentPage={safeMilestonePage}
            totalPages={totalMilestonePages}
            totalItems={milestones.length}
            itemLabel={milestones.length === 1 ? "record" : "records"}
            onPageChange={(nextPage) => {
              hasPaginatedMilestonesRef.current = true;
              setMilestonePage(nextPage);
            }}
          />
        </div>
      </section>
    </>
  );
}
