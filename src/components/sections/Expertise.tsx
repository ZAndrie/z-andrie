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
  const [showAllMilestones, setShowAllMilestones] = useState(false);

  const visibleMilestones = showAllMilestones ? milestones : milestones.slice(0, 4);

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

      {/* ── SECTION 2: ALTERNATING EDITORIAL ROWS FOR EDUCATION & EXPERIENCE (MATCHING WORKS) ── */}
      <section
        id="expertise"
        className="pt-24 pb-16 sm:py-24 md:py-36 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10"
      >
        <div className="max-w-[1160px] mx-auto">
          {/* Quiet Micro-Label + Hairline */}
          <div className="pb-4 border-b border-[var(--border)] flex items-center justify-between text-[13px] text-[var(--muted)]">
            <span>Education &amp; experience</span>
            <span className="tabular-nums">
              {String(milestones.length).padStart(2, "0")}{" "}
              {milestones.length === 1 ? "record" : "records"}
            </span>
          </div>

          {/* Alternating Full-Width Editorial Rows matching Works */}
          <div className="work-list divide-y divide-[var(--border)] border-b border-[var(--border)]">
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
                  className="work-row group py-7 sm:py-12 md:py-14 transition-opacity duration-300"
                >
                  <div
                    className={`flex items-baseline justify-between gap-4 sm:gap-6 flex-row ${
                      isEven ? "sm:flex-row" : "sm:flex-row-reverse"
                    }`}
                  >
                    {/* Giant Hollow Outlined Times New Roman Numeral */}
                    <span className="num-outline text-[clamp(2.25rem,8.5vw,7.4rem)] leading-[0.88] tracking-[-0.03em] shrink-0 select-none">
                      {num}
                    </span>

                    {/* Giant Solid Times New Roman Milestone Title & Details */}
                    <div
                      className={`min-w-0 flex-1 text-right ${
                        isEven ? "sm:text-right" : "sm:text-left"
                      }`}
                    >
                      <h3 className="font-display text-[clamp(1.65rem,5.4vw,4.5rem)] leading-[1.04] sm:leading-[0.98] tracking-[-0.03em] text-[var(--fg)] break-words group-hover:italic transition-all">
                        {item.title}
                      </h3>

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
