"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { scrollToTarget } from "@/lib/smoothScroll";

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

function getSkillTags(title: string, subtitle?: string, tags?: string[]): string[] {
  if (tags && tags.length > 0) return tags;
  if (subtitle && subtitle.includes(",")) {
    return subtitle
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  const t = (title || "").toLowerCase();
  if (t.includes("qa") || t.includes("quality") || t.includes("test")) {
    return ["Manual & Functional QA", "Test Matrices", "Cross-Browser Audits"];
  }
  if (t.includes("ui") || t.includes("ux") || t.includes("design")) {
    return ["Figma", "Interaction Flows", "Design Systems"];
  }
  return [];
}

function getMilestoneSpotlightWord(m: ResumeItem): string {
  if (m.spotlightWord) return m.spotlightWord;
  const t = (m.title || "").toLowerCase();
  if (t.includes("bs") || t.includes("information technology") || t.includes("bachelor")) return "BSIT";
  if (t.includes("senior high") || t.includes("shs") || t.includes("tvl") || t.includes("ict")) return "SHS";
  if (t.includes("junior high") || t.includes("jhs") || t.includes("high school")) return "JHS";
  if (t.includes("student assistant") || t.includes("assistant") || t.includes("cor jesu")) return "IT LAB";
  if (t.includes("engineer") || t.includes("developer")) return "DEV";
  const words = (m.title || "").trim().split(/\s+/);
  return words.length > 0 ? words[0].toUpperCase() : "CJC";
}

const DEFAULT_EXPERTISE_ITEMS: ResumeItem[] = [
  {
    id: "exp-1",
    category: "skills",
    title: "UI/UX Design & Prototyping",
    subtitle: "Figma, User Flows, Design Systems & High-Fidelity Wireframes",
    year: "Practice",
    order: 1,
    discipline: "Design Systems",
    desc: "Turning complex product requirements into clear user journeys, Figma prototypes, and consistent component libraries.",
    tags: ["Figma", "Design Systems", "Prototyping", "User Flows"],
  },
  {
    id: "exp-2",
    category: "skills",
    title: "Quality Assurance & Testing",
    subtitle: "Manual Testing, Test Matrices, Bug Lifecycle Tracking",
    year: "Practice",
    order: 2,
    discipline: "Verification",
    desc: "Structured functional, responsive, and cross-browser verification to catch regressions before release.",
    tags: ["QA Testing", "Test Matrices", "Bug Tracking", "Cross-Browser"],
  },
  {
    id: "exp-3",
    category: "skills",
    title: "React & Next.js Full-Stack",
    subtitle: "Next.js App Router, React 19, TypeScript, Server Components",
    year: "Practice",
    order: 3,
    discipline: "Web Architecture",
    desc: "Building server-rendered and interactive web apps with React, TypeScript, and maintainable data layers.",
    tags: ["React 19", "Next.js 16", "TypeScript", "Tailwind CSS"],
  },
  {
    id: "exp-4",
    category: "skills",
    title: "Motion & Interactive 3D",
    subtitle: "Responsive Layouts, GSAP, Three.js & GLSL",
    year: "Practice",
    order: 4,
    discipline: "Interactive UI",
    desc: "Editorial scroll choreography, tactile UI transitions, and lightweight WebGL environments built with Three.js.",
    tags: ["Tailwind", "GSAP", "Three.js", "WebGL"],
  },
  {
    id: "exp-7",
    category: "education",
    title: "BS Information Technology",
    subtitle: "Cor Jesu College · Software & Full-Stack Systems",
    year: "2023 — 2027",
    order: 7,
    roleType: "Degree Program",
    bullets: [
      "Software engineering foundations, full-stack development, and relational database architecture.",
      "Hands-on coursework in systems integration, modern JavaScript frameworks, and software design.",
    ],
    spotlightWord: "BSIT",
  },
  {
    id: "exp-8",
    category: "education",
    title: "Senior High School (TVL / ICT)",
    subtitle: "Cor Jesu College · Information & Communications Technology",
    year: "2021 — 2023",
    order: 8,
    roleType: "Academic Track",
    bullets: [
      "Completed the Technical-Vocational-Livelihood ICT track focused on computer programming.",
      "Built foundational fluency in web technologies, hardware servicing, and networking.",
    ],
    spotlightWord: "SHS",
  },
  {
    id: "exp-9",
    category: "education",
    title: "Junior High School",
    subtitle: "Digos City National High School",
    year: "2017 — 2021",
    order: 9,
    roleType: "Secondary Education",
    bullets: [
      "Completed secondary education with active participation in computer science electives.",
    ],
    spotlightWord: "JHS",
  },
  {
    id: "exp-10",
    category: "experience",
    title: "Student Assistant",
    subtitle: "Cor Jesu College · IT Facilities, Lab Support & Digital Inventory",
    year: "2023 — 2027",
    order: 10,
    roleType: "Work Appointment",
    bullets: [
      "Maintained laboratory computing facilities, workstation networks, and student lab software.",
      "Tracked hardware inventory, diagnosed system issues, and supported students with technical tooling.",
    ],
    spotlightWord: "IT LAB",
  },
];

const TOOLING_LIST = [
  "React 19",
  "Next.js",
  "TypeScript",
  "Tailwind CSS",
  "Three.js",
  "GSAP",
  "Node.js",
  "PHP & Laravel",
  "PostgreSQL",
  "MySQL",
  "Figma",
  "Git",
];

export default function Expertise({ initialItems = [] }: { initialItems?: ResumeItem[] }) {
  const allItems =
    initialItems && initialItems.length > 0 ? initialItems : DEFAULT_EXPERTISE_ITEMS;

  const skillItems = allItems.filter((i) => !i.category || i.category === "skills");
  const eduItems = allItems.filter((i) => i.category === "education");
  const expItems = allItems.filter((i) => i.category === "experience");

  const orderedMilestones = [...eduItems, ...expItems];
  const totalMilestones = Math.max(1, orderedMilestones.length);

  const [activeMilestoneIndex, setActiveMilestoneIndex] = useState(0);

  const pathContainerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const timelineProgressRef = useRef<HTMLDivElement>(null);
  const activeMilestoneIndexRef = useRef(0);

  const activeMilestone = orderedMilestones[activeMilestoneIndex] || orderedMilestones[0];
  const isEducation = activeMilestone?.category === "education";
  const scrollDistance = Math.max(1, totalMilestones - 1) * 480;

  const goToMilestone = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(totalMilestones - 1, index));
      activeMilestoneIndexRef.current = clamped;
      setActiveMilestoneIndex(clamped);

      const trig = triggerRef.current;
      if (trig) {
        const start = trig.start;
        const end = trig.end;
        const targetProgress = clamped / Math.max(1, totalMilestones - 1);
        const targetScroll = start + targetProgress * (end - start);
        scrollToTarget(targetScroll, { duration: 0.7 });
      }
    },
    [totalMilestones]
  );

  useGSAP(
    () => {
      const container = pathContainerRef.current;
      if (!container) return;

      const trig = ScrollTrigger.create({
        trigger: container,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          if (timelineProgressRef.current) {
            timelineProgressRef.current.style.transform = `scaleX(${Math.max(0.03, p)})`;
          }
          const idx = Math.min(totalMilestones - 1, Math.floor(p * totalMilestones));
          if (idx !== activeMilestoneIndexRef.current) {
            activeMilestoneIndexRef.current = idx;
            setActiveMilestoneIndex(idx);
          }
        },
      });

      triggerRef.current = trig;
      ScrollTrigger.refresh();

      return () => {
        trig.kill();
        triggerRef.current = null;
      };
    },
    { scope: pathContainerRef, dependencies: [totalMilestones] }
  );

  useEffect(() => {
    activeMilestoneIndexRef.current = activeMilestoneIndex;
  }, [activeMilestoneIndex]);

  // Keyboard navigation while trajectory stage is active
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const container = pathContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const isActive = rect.top <= 120 && rect.bottom >= 120;
      if (!isActive) return;

      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        const current = activeMilestoneIndexRef.current;
        if (current < totalMilestones - 1) {
          e.preventDefault();
          goToMilestone(current + 1);
        }
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        const current = activeMilestoneIndexRef.current;
        if (current > 0) {
          e.preventDefault();
          goToMilestone(current - 1);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [totalMilestones, goToMilestone]);

  const displayPillars = skillItems.map((item, idx) => ({
    code: String(idx + 1).padStart(2, "0"),
    discipline: item.discipline || "Core Practice",
    title: item.title,
    desc: item.desc || item.subtitle || "",
    tags: getSkillTags(item.title, item.subtitle, item.tags),
  }));

  const milestoneBullets: string[] =
    activeMilestone?.achievements && activeMilestone.achievements.length > 0
      ? activeMilestone.achievements
      : activeMilestone?.bullets && activeMilestone.bullets.length > 0
      ? activeMilestone.bullets
      : activeMilestone?.desc
      ? activeMilestone.desc.includes("\n")
        ? activeMilestone.desc
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean)
        : [activeMilestone.desc]
      : [];

  return (
    <>
      {/* ── PART 1: SKILLS & DISCIPLINES (SWISS HAIRLINE GRID) ── */}
      <section
        id="skills"
        className="py-24 md:py-32 px-6 md:px-12 bg-[var(--bg)]/85 text-[var(--fg)] border-t border-[var(--border)] relative z-10"
      >
        <div className="max-w-[1440px] mx-auto">
          {/* Index Rule */}
          <div className="flex items-center justify-between pb-5 mb-12 border-b border-[var(--border)] font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--muted)]">
            <span className="flex items-center gap-2.5">
              <span className="text-[var(--accent)]">03</span>
              <span>/</span>
              <span className="text-[var(--fg)]">Skills &amp; Stack</span>
            </span>
            <span className="hidden sm:inline">Capabilities</span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <h2 className="font-display text-[38px] sm:text-[50px] md:text-[60px] leading-[0.98] tracking-[-0.02em] text-[var(--fg)]">
              Disciplines &amp;{" "}
              <span className="italic text-[var(--muted)]">everyday tools.</span>
            </h2>
            <p className="text-[14px] text-[var(--muted)] max-w-[400px] leading-relaxed">
              Synced from my portfolio repository—covering interface engineering, quality
              assurance, and full-stack web architecture.
            </p>
          </div>

          {/* Crisp Hairline Architectural Matrix */}
          <div
            className={`grid grid-cols-1 ${
              displayPillars.length > 1 ? "md:grid-cols-2" : "md:grid-cols-1"
            } border-t border-l border-[var(--border)]`}
          >
            {displayPillars.map((pillar) => (
              <div
                key={pillar.code}
                className="group p-7 sm:p-9 border-r border-b border-[var(--border)] bg-[var(--bg)]/60 hover:bg-[var(--bg-elevated)] transition-colors duration-300 flex flex-col justify-between gap-8"
              >
                <div>
                  <div className="flex items-center justify-between mb-6 font-mono text-[10px] tracking-[0.16em] uppercase">
                    <span className="text-[var(--accent)]">{pillar.code}</span>
                    <span className="text-[var(--subtle)]">{pillar.discipline}</span>
                  </div>

                  <h3 className="font-display text-[28px] sm:text-[34px] leading-[1.06] text-[var(--fg)] mb-3">
                    {pillar.title}
                  </h3>

                  {pillar.desc && (
                    <p className="text-[14px] text-[var(--muted)] leading-[1.7] max-w-[520px]">
                      {pillar.desc}
                    </p>
                  )}
                </div>

                {/* Inline Monospace Tool Tags */}
                {pillar.tags.length > 0 && (
                  <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[10px] tracking-[0.12em] uppercase text-[var(--muted)]">
                    {pillar.tags.map((tag, i) => (
                      <span key={tag} className="inline-flex items-center gap-2.5">
                        {i > 0 && (
                          <span aria-hidden="true" className="text-[var(--subtle)]">
                            ·
                          </span>
                        )}
                        <span>{tag}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Quiet Horizontal Tooling Band */}
          <div className="border-x border-b border-[var(--border)] px-7 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--bg-elevated)]/40">
            <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--subtle)] shrink-0">
              Production Stack
            </span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[11px] text-[var(--fg)]">
              {TOOLING_LIST.map((tool, i) => (
                <span key={tool} className="inline-flex items-center gap-3">
                  {i > 0 && (
                    <span aria-hidden="true" className="text-[var(--subtle)]">
                      /
                    </span>
                  )}
                  <span>{tool}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── PART 2: STICKY TRAJECTORY TIMELINE (EDUCATION & EXPERIENCE) ── */}
      {orderedMilestones.length > 0 && activeMilestone && (
        <section
          id="expertise"
          ref={pathContainerRef}
          style={{
            height: `calc(100vh + ${scrollDistance}px)`,
          }}
          className="relative w-full text-[var(--fg)] border-t border-[var(--border)] select-none"
        >
          <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between pt-[76px] md:pt-[86px] pb-6 px-6 md:px-12 bg-[var(--bg)]/92 z-20 will-change-transform">
            {/* Top Index Header */}
            <div className="w-full max-w-[1440px] mx-auto pb-3 border-b border-[var(--border)] flex items-center justify-between font-mono text-[10px] sm:text-[11px] tracking-[0.16em] uppercase text-[var(--muted)]">
              <span className="flex items-center gap-2.5">
                <span className="text-[var(--accent)]">04</span>
                <span>/</span>
                <span className="text-[var(--fg)]">Trajectory</span>
                <span className="hidden sm:inline text-[var(--subtle)]">
                  · Education &amp; Work
                </span>
              </span>
              <span className="tabular-nums text-[var(--fg)]">
                {String(activeMilestoneIndex + 1).padStart(2, "0")} /{" "}
                {String(totalMilestones).padStart(2, "0")}
              </span>
            </div>

            {/* Main 3-Column Editorial Stage */}
            <div className="w-full max-w-[1440px] mx-auto flex-1 grid grid-cols-1 md:grid-cols-12 gap-8 items-center min-h-0 py-4">
              {/* Left Column: Active Milestone Details */}
              <div className="md:col-span-6 flex flex-col justify-between h-full py-1">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.16em] uppercase">
                    <span className="text-[var(--accent)]">
                      {isEducation ? "Education" : "Experience"}
                    </span>
                    <span className="text-[var(--subtle)]">·</span>
                    <span className="text-[var(--fg)] tabular-nums">
                      {activeMilestone.year}
                    </span>
                  </div>

                  <div className="inline-flex items-center border border-[var(--border-strong)] divide-x divide-[var(--border-strong)]">
                    <button
                      type="button"
                      onClick={() => goToMilestone(activeMilestoneIndex - 1)}
                      disabled={activeMilestoneIndex === 0}
                      aria-label="Previous milestone"
                      className="w-8 h-8 flex items-center justify-center font-mono text-xs text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] disabled:opacity-25 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => goToMilestone(activeMilestoneIndex + 1)}
                      disabled={activeMilestoneIndex === totalMilestones - 1}
                      aria-label="Next milestone"
                      className="w-8 h-8 flex items-center justify-center font-mono text-xs text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] disabled:opacity-25 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                      ↓
                    </button>
                  </div>
                </div>

                <div className="my-auto py-4">
                  <h2
                    key={`m-title-${activeMilestone.id}`}
                    className="font-display text-[36px] sm:text-[48px] md:text-[56px] leading-[0.98] tracking-[-0.02em] text-[var(--fg)]"
                  >
                    {activeMilestone.title}
                  </h2>

                  <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-[var(--muted)] mt-3">
                    {activeMilestone.roleType ||
                      (isEducation ? "Academic Program" : "Appointment")}
                  </p>

                  {activeMilestone.subtitle && (
                    <p className="text-[14px] sm:text-[15px] text-[var(--fg)]/85 mt-2">
                      {activeMilestone.subtitle}
                    </p>
                  )}

                  {milestoneBullets.length > 0 && (
                    <ul className="mt-6 pt-4 border-t border-[var(--border)] divide-y divide-[var(--border)]">
                      {milestoneBullets.map((bullet, bIdx) => (
                        <li
                          key={bIdx}
                          className="py-2.5 flex items-baseline gap-3 text-[13px] sm:text-[14px] text-[var(--muted)] leading-relaxed"
                        >
                          <span className="font-mono text-[10px] text-[var(--accent)] shrink-0">
                            —
                          </span>
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--subtle)]">
                  Scroll or use ↑ / ↓ keys to step through milestones
                </div>
              </div>

              {/* Center Column: Minimal Editorial Monolith */}
              <div className="md:col-span-3 hidden md:flex items-center justify-center">
                <div className="w-full max-w-[240px] aspect-square border border-[var(--border)] bg-[var(--bg-elevated)] flex flex-col items-center justify-center p-6 text-center">
                  <span
                    key={`word-${activeMilestone.id}`}
                    className="font-display text-[52px] lg:text-[62px] leading-none text-[var(--fg)] tracking-[-0.03em]"
                  >
                    {getMilestoneSpotlightWord(activeMilestone)}
                  </span>

                  <span className="w-8 h-[1px] bg-[var(--border-strong)] my-4" />

                  <span className="font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--muted)] tabular-nums">
                    {activeMilestone.year}
                  </span>
                </div>
              </div>

              {/* Right Column: Dual-Category Trajectory Index */}
              <div className="md:col-span-3 hidden md:flex flex-col justify-between h-full py-1 pl-6 border-l border-[var(--border)]">
                <div className="flex flex-col gap-5">
                  <div>
                    <span className="block font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--subtle)] mb-2.5">
                      Education
                    </span>
                    <div className="flex flex-col divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
                      {eduItems.map((m, eduIdx) => {
                        const isActive = eduIdx === activeMilestoneIndex;
                        const displayYear = m.year
                          ? m.year.includes("—")
                            ? m.year.split("—")[0].trim()
                            : m.year
                          : "";
                        return (
                          <button
                            key={m.id || eduIdx}
                            type="button"
                            onClick={() => goToMilestone(eduIdx)}
                            className={`text-left py-2.5 pl-3 pr-2 border-l-2 transition-colors cursor-pointer ${
                              isActive
                                ? "border-[var(--accent)] bg-[var(--bg-elevated)]/70 text-[var(--fg)]"
                                : "border-transparent text-[var(--muted)] hover:text-[var(--fg)]"
                            }`}
                          >
                            <span className="block font-mono text-[10px] text-[var(--subtle)] tabular-nums">
                              {displayYear}
                            </span>
                            <span className="block text-[12px] truncate mt-0.5">{m.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {expItems.length > 0 && (
                    <div>
                      <span className="block font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--subtle)] mb-2.5">
                        Experience
                      </span>
                      <div className="flex flex-col divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
                        {expItems.map((m, expIdx) => {
                          const globalIdx = eduItems.length + expIdx;
                          const isActive = globalIdx === activeMilestoneIndex;
                          const displayYear = m.year
                            ? m.year.includes("—")
                              ? m.year.split("—")[0].trim()
                              : m.year
                            : "";
                          return (
                            <button
                              key={m.id || expIdx}
                              type="button"
                              onClick={() => goToMilestone(globalIdx)}
                              className={`text-left py-2.5 pl-3 pr-2 border-l-2 transition-colors cursor-pointer ${
                                isActive
                                  ? "border-[var(--accent)] bg-[var(--bg-elevated)]/70 text-[var(--fg)]"
                                  : "border-transparent text-[var(--muted)] hover:text-[var(--fg)]"
                              }`}
                            >
                              <span className="block font-mono text-[10px] text-[var(--subtle)] tabular-nums">
                                {displayYear}
                              </span>
                              <span className="block text-[12px] truncate mt-0.5">{m.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 font-mono text-[10px] tracking-[0.14em] uppercase text-[var(--subtle)] flex justify-between">
                  <span>Section</span>
                  <span className="text-[var(--fg)]">
                    {isEducation ? "Academic" : "Work"}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Hairline Scrub Track */}
            <div className="w-full max-w-[1440px] mx-auto pt-2">
              <div className="w-full h-[1px] bg-[var(--border)] relative overflow-hidden">
                <div
                  ref={timelineProgressRef}
                  className="absolute inset-0 bg-[var(--accent)] will-change-transform origin-left"
                  style={{ transform: "scaleX(0.03)" }}
                />
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
