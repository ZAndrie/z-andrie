"use client";

import { useState } from "react";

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
  const [activeMilestone, setActiveMilestone] = useState(0);

  const prevMilestone = () => {
    setActiveMilestone((idx) => (idx === 0 ? milestones.length - 1 : idx - 1));
  };
  const nextMilestone = () => {
    setActiveMilestone((idx) => (idx === milestones.length - 1 ? 0 : idx + 1));
  };

  // Dynamic horizontal accordion grid template (`2fr 1fr 1fr`, `1fr 2fr 1fr`, `1fr 1fr 2fr`)
  const gridCols = pillars
    .map((_, idx) => (idx === activeSkill ? "2fr" : "1fr"))
    .join(" ");

  return (
    <>
      {/* ── SECTION 1: HORIZONTAL EXPANDING SKILLS ACCORDION ── */}
      <section
        id="skills"
        className="pt-24 pb-16 sm:py-24 md:py-36 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10"
      >
        <div className="max-w-[1160px] mx-auto">
          <div className="pb-4 mb-10 sm:mb-12 border-b border-[var(--border)] flex items-center justify-between text-[13px] text-[var(--muted)]">
            <span>How I can help</span>
            <span className="hidden sm:inline">Hover to explore</span>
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
                  className={`py-8 md:py-6 transition-opacity duration-300 cursor-pointer flex flex-col justify-between ${
                    idx === 0 ? "md:pr-10" : idx === pillars.length - 1 ? "md:pl-10" : "md:px-10"
                  }`}
                >
                  <div>
                    <span className="block text-[13px] text-[var(--muted)] mb-10 md:mb-14">
                      0{idx + 1}
                    </span>

                    <h3 className="font-display text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.025em] text-[var(--fg)] mb-6">
                      {pillar.title}
                    </h3>

                    <div
                      className={`transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive
                          ? "opacity-100 translate-y-0 max-h-[260px]"
                          : "opacity-100 md:opacity-0 md:translate-y-2 md:max-h-0 md:overflow-hidden"
                      }`}
                    >
                      <p className="text-[15px] sm:text-[16px] leading-[1.68] text-[var(--fg)]/85 max-w-[420px]">
                        {pillar.desc}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`pt-6 text-[12px] text-[var(--muted)] transition-opacity duration-500 ${
                      isActive ? "opacity-100" : "opacity-80 md:opacity-0"
                    }`}
                  >
                    {pillar.tools}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── SECTION 2: EDITORIAL IN-PLACE FADE SLIDER FOR TRAJECTORY ── */}
      <section
        id="expertise"
        className="pt-24 pb-16 sm:py-24 md:py-36 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10"
      >
        <div className="max-w-[1160px] mx-auto">
          <div className="pb-4 mb-10 sm:mb-14 border-b border-[var(--border)] flex items-center justify-between text-[13px] text-[var(--muted)]">
            <span>Education &amp; experience</span>
            <span className="tabular-nums">
              {String(activeMilestone + 1).padStart(2, "0")} /{" "}
              {String(milestones.length).padStart(2, "0")}
            </span>
          </div>

          {/* In-Place Cross-Fade Single-Cell Grid */}
          <div className="grid">
            {milestones.map((item, idx) => {
              const isCurrent = idx === activeMilestone;
              const highlights =
                item.achievements && item.achievements.length > 0
                  ? item.achievements
                  : item.bullets && item.bullets.length > 0
                  ? item.bullets
                  : item.desc
                  ? [item.desc]
                  : [];

              return (
                <div
                  key={item.id || idx}
                  aria-hidden={!isCurrent}
                  className={`col-start-1 row-start-1 transition-opacity duration-500 ease-in-out ${
                    isCurrent
                      ? "opacity-100 pointer-events-auto"
                      : "opacity-0 pointer-events-none select-none"
                  }`}
                >
                  <p className="font-display text-[28px] sm:text-[44px] md:text-[52px] leading-[1.12] tracking-[-0.025em] text-[var(--fg)] max-w-[960px] break-words">
                    {item.title}
                    {item.year && (
                      <span className="italic text-[var(--muted)]"> — {item.year}</span>
                    )}
                  </p>

                  {highlights.length > 0 && (
                    <p className="text-[17px] sm:text-[22px] leading-[1.55] text-[var(--fg)]/80 mt-5 sm:mt-6 max-w-[820px]">
                      {highlights[0]}
                    </p>
                  )}

                  {highlights.length > 1 && (
                    <p className="text-[14px] sm:text-[15px] leading-[1.7] text-[var(--muted)] mt-3 max-w-[760px]">
                      {highlights.slice(1).join(" ")}
                    </p>
                  )}

                  <div className="mt-8 sm:mt-10">
                    <p className="text-[15px] font-medium text-[var(--fg)]">
                      {item.subtitle || item.institution || "Cor Jesu College"}
                    </p>
                    <p className="text-[13px] text-[var(--muted)] mt-0.5">
                      {item.roleType ||
                        (item.category === "experience" ? "Work Experience" : "Education")}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Controls: 44px Touch-Friendly Milestone Stepper Left + Dual 52px Circular Arrows Right */}
          <div className="mt-8 sm:mt-10 pt-4 sm:pt-6 flex items-center justify-between gap-4 sm:gap-6">
            <div className="flex flex-wrap items-center">
              {milestones.map((m, idx) => (
                <button
                  key={m.id || idx}
                  type="button"
                  onClick={() => setActiveMilestone(idx)}
                  aria-label={`View milestone ${idx + 1}: ${m.title}`}
                  className="min-h-[44px] px-1.5 flex items-center justify-center cursor-pointer group"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      idx === activeMilestone
                        ? "w-8 bg-[var(--fg)]"
                        : "w-2.5 bg-[var(--border-strong)] group-hover:bg-[var(--muted)]"
                    }`}
                  />
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={prevMilestone}
                aria-label="Previous milestone"
                className="w-[52px] h-[52px] rounded-full border border-[var(--fg)] text-[var(--fg)] flex items-center justify-center text-base hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] transition-colors cursor-pointer"
              >
                ←
              </button>
              <button
                type="button"
                onClick={nextMilestone}
                aria-label="Next milestone"
                className="w-[52px] h-[52px] rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] border border-[var(--inverse-bg)] flex items-center justify-center text-base hover:opacity-85 transition-opacity cursor-pointer"
              >
                →
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
