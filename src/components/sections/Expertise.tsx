"use client";

import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { Plus, Minus } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Pagination from "@/components/ui/Pagination";
import ScrubHeading from "@/components/ui/ScrubHeading";
import { anchorSectionOnPageChange, getLenis } from "@/lib/smoothScroll";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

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
  kind: "design" | "dev" | "qa" | "writing";
  title: string;
  desc: string;
  bullets: string[];
}

const FALLBACK_SKILLS: SkillPillar[] = [
  {
    id: "skill-ui",
    kind: "design",
    title: "UI/UX & Interfaces",
    desc: "Clear visual hierarchies, responsive design systems, and interactive prototypes shaped around real usability.",
    bullets: [
      "Figma wireframes & component systems",
      "Responsive desktop & mobile layouts",
      "Deliberate typography & motion polish",
    ],
  },
  {
    id: "skill-dev",
    kind: "dev",
    title: "Full-Stack Web Systems",
    desc: "Fast, maintainable web applications built from relational databases and structured APIs to crisp frontends.",
    bullets: [
      "Next.js, React, TypeScript & Vue apps",
      "PHP / Laravel & Node.js server APIs",
      "Database modeling, auth & deployment",
    ],
  },
  {
    id: "skill-qa",
    kind: "qa",
    title: "Quality Assurance",
    desc: "Structured functional testing, test matrices, and cross-browser audits that keep releases dependable.",
    bullets: [
      "End-to-end functional test cases",
      "Cross-browser & mobile regression audits",
      "Performance & accessibility validation",
    ],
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
];

function enrichSkillPillar(item: ResumeItem): SkillPillar {
  const title = item.title || "Practice";
  const lower = title.toLowerCase();

  const kind: SkillPillar["kind"] =
    lower.includes("qa") || lower.includes("quality") || lower.includes("test")
      ? "qa"
      : lower.includes("author") ||
        lower.includes("writer") ||
        lower.includes("writing") ||
        lower.includes("book") ||
        lower.includes("novel") ||
        lower.includes("story") ||
        lower.includes("editorial") ||
        lower.includes("wattpad")
      ? "writing"
      : lower.includes("ui") ||
        lower.includes("ux") ||
        lower.includes("graphic") ||
        lower.includes("design") ||
        lower.includes("visual")
      ? "design"
      : "dev";

  const fallback = FALLBACK_SKILLS.find((s) => s.kind === kind) || FALLBACK_SKILLS[1];
  const rawBullets =
    item.achievements && item.achievements.length > 0
      ? item.achievements
      : item.bullets && item.bullets.length > 0
      ? item.bullets
      : item.tags && item.tags.length > 0
      ? item.tags
      : fallback.bullets;

  const isGraphicDesign = lower.includes("graphic") || lower.includes("visual");
  const cleanSubtitle = (item.subtitle || "").trim();
  const isDescriptiveSubtitle =
    cleanSubtitle.length >= 20 || cleanSubtitle.split(/\s+/).filter(Boolean).length >= 4;
  const cleanSingleLineDesc =
    item.desc && !item.desc.includes("\n") && !rawBullets.includes(item.desc.trim())
      ? item.desc.trim()
      : "";

  const desc = cleanSingleLineDesc
    ? cleanSingleLineDesc
    : isDescriptiveSubtitle
    ? cleanSubtitle
    : kind === "writing"
    ? "Original fiction, narrative craft, and long-form storytelling published for dedicated readers."
    : isGraphicDesign
    ? "Brand collateral, editorial layouts, posters, and clean visual graphics shaped with disciplined typography."
    : fallback.desc;

  return {
    id: item.id || title,
    kind,
    title,
    desc,
    bullets: rawBullets.slice(0, 6),
  };
}

/**
 * Interactive CSS 3D monochrome geometric emblem that subtly tilts toward the pointer.
 */
function ServiceObject3D({ kind }: { kind: SkillPillar["kind"] }) {
  const boxRef = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = boxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(520px) rotateX(${(-ny * 22).toFixed(1)}deg) rotateY(${(
      nx * 24
    ).toFixed(1)}deg)`;
  };

  const handleLeave = () => {
    if (boxRef.current) {
      boxRef.current.style.transform = "perspective(520px) rotateX(0deg) rotateY(0deg)";
    }
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="w-16 h-16 flex items-center justify-center mb-6 select-none"
      aria-hidden="true"
    >
      <div
        ref={boxRef}
        className="w-14 h-14 relative transition-transform duration-300 ease-out"
        style={{ transformStyle: "preserve-3d" }}
      >
        {kind === "design" && (
          <>
            <div
              className="absolute inset-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)]"
              style={{ transform: "translateZ(-8px) translate(-4px, 4px)" }}
            />
            <div
              className="absolute inset-1 rounded-lg border border-[var(--fg)]/70 bg-[var(--bg)] flex flex-col justify-between p-2"
              style={{ transform: "translateZ(8px)" }}
            >
              <span className="w-5 h-1 rounded-full bg-[var(--fg)]" />
              <div className="grid grid-cols-2 gap-1">
                <span className="h-3 rounded-[3px] border border-[var(--border-strong)]" />
                <span className="h-3 rounded-[3px] bg-[var(--fg)]/15 border border-[var(--border-strong)]" />
              </div>
            </div>
          </>
        )}

        {kind === "dev" && (
          <>
            <div
              className="absolute inset-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)]"
              style={{ transform: "translateZ(-8px) translate(4px, 4px)" }}
            />
            <div
              className="absolute inset-1 rounded-lg border border-[var(--fg)]/75 bg-[var(--bg)] flex flex-col overflow-hidden"
              style={{ transform: "translateZ(8px)" }}
            >
              <div className="h-3 border-b border-[var(--border-strong)] px-1.5 flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-[var(--fg)]" />
                <span className="w-1 h-1 rounded-full bg-[var(--muted)]" />
              </div>
              <div className="flex-1 flex items-center justify-center font-mono text-[11px] font-medium text-[var(--fg)]">
                &lt;/&gt;
              </div>
            </div>
          </>
        )}

        {kind === "qa" && (
          <>
            <div
              className="absolute inset-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)]"
              style={{ transform: "translateZ(-8px) translate(-3px, 4px)" }}
            />
            <div
              className="absolute inset-1 rounded-lg border border-[var(--fg)]/75 bg-[var(--bg)] grid grid-cols-2 grid-rows-2 p-1.5 gap-1"
              style={{ transform: "translateZ(8px)" }}
            >
              <span className="rounded-[3px] bg-[var(--fg)]" />
              <span className="rounded-[3px] border border-[var(--border-strong)]" />
              <span className="rounded-[3px] border border-[var(--border-strong)]" />
              <span className="rounded-[3px] bg-[var(--fg)]/30 border border-[var(--fg)]/60" />
            </div>
          </>
        )}

        {kind === "writing" && (
          <>
            <div
              className="absolute inset-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)]"
              style={{ transform: "translateZ(-8px) translate(-4px, 4px)" }}
            />
            <div
              className="absolute inset-1 rounded-lg border border-[var(--fg)]/75 bg-[var(--bg)] flex flex-col justify-between p-2"
              style={{ transform: "translateZ(8px)" }}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="w-4 h-1 rounded-full bg-[var(--fg)]" />
                <span className="w-1.5 h-1.5 rounded-full border border-[var(--fg)]/70" />
              </div>
              <div className="flex flex-col gap-1">
                <span className="w-full h-[2px] rounded-full bg-[var(--fg)]/60" />
                <span className="w-4/5 h-[2px] rounded-full bg-[var(--border-strong)]" />
                <span className="w-3/5 h-[2px] rounded-full bg-[var(--border-strong)]" />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function Expertise({ initialItems = [] }: { initialItems?: ResumeItem[] }) {
  const rawSkills = initialItems.filter((i) => !i.category || i.category === "skills");
  const rawEdu = initialItems.filter((i) => i.category === "education");
  const rawExp = initialItems.filter((i) => i.category === "experience");

  const mappedSkills: SkillPillar[] = rawSkills.map(enrichSkillPillar);
  if (mappedSkills.length < 3) {
    for (const fallback of FALLBACK_SKILLS) {
      if (mappedSkills.length >= 3) break;
      const exists = mappedSkills.some((s) => s.kind === fallback.kind);
      if (!exists) mappedSkills.push(fallback);
    }
  }
  const pillars = mappedSkills;
  const pillarsGridClass =
    pillars.length === 1
      ? "grid-cols-1 max-w-[540px]"
      : pillars.length === 2 || pillars.length === 4
      ? "grid-cols-1 md:grid-cols-2 gap-10 md:gap-x-12 md:gap-y-12"
      : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 md:gap-8";

  const milestones: ResumeItem[] =
    rawEdu.length + rawExp.length > 0 ? [...rawExp, ...rawEdu] : DEFAULT_MILESTONES;

  const [milestonePage, setMilestonePage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(milestones[0]?.id ?? null);

  const expertiseSectionRef = useRef<HTMLElement>(null);
  const hasPaginatedMilestonesRef = useRef(false);

  const milestonesPerPage = 10;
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
    }, 220);
    return () => window.clearTimeout(timer);
  }, [safeMilestonePage]);

  return (
    <>
      {/* ── SECTION 1: 3-COLUMN STUDIO SERVICES GRID (`#skills`) ── */}
      <section
        id="skills"
        className="py-20 sm:py-28 md:py-32 px-5 sm:px-8 md:px-14 bg-transparent text-[var(--fg)] border-b border-[var(--border)] relative z-10 overflow-x-clip"
      >
        <div className="max-w-[1280px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12 sm:mb-16">
            <div>
              <p className="editorial-kicker text-[var(--muted)] mb-2">03 · Capabilities</p>
              <ScrubHeading text="SERVICES" className="text-[clamp(2rem,4.4vw,3.75rem)]" />
            </div>
            <p className="text-[14px] text-[var(--muted)] max-w-[360px] leading-relaxed">
              Practical design, full-stack engineering, and quality verification for modern web
              products.
            </p>
          </div>

          <div className={`grid ${pillarsGridClass}`}>
            {pillars.map((pillar, idx) => (
              <div
                key={pillar.id}
                className="border-t border-[var(--border-strong)] pt-7 flex flex-col"
              >
                <div className="flex items-start justify-between gap-4">
                  <ServiceObject3D kind={pillar.kind} />
                  <span className="font-mono text-[11px] text-[var(--subtle)] tabular-nums">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>

                <h3 className="font-display text-[24px] sm:text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] text-[var(--fg)]">
                  {pillar.title}
                </h3>

                <p className="text-[14px] sm:text-[15px] leading-[1.68] text-[var(--muted)] mt-3">
                  {pillar.desc}
                </p>

                <ul className="mt-6 flex flex-col gap-2.5 text-[13px] text-[var(--fg)]/85">
                  {pillar.bullets.map((bullet, bIdx) => (
                    <li key={bIdx} className="flex items-start gap-2.5 leading-snug">
                      <span
                        aria-hidden="true"
                        className="font-mono text-[var(--muted)] shrink-0 mt-[1px]"
                      >
                        +
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 2: INTERACTIVE VERTICAL TIMELINE FOR EXPERIENCE & EDUCATION (`#expertise`) ── */}
      <section
        ref={expertiseSectionRef}
        id="expertise"
        className="py-20 sm:py-28 md:py-32 px-5 sm:px-8 md:px-14 bg-transparent text-[var(--fg)] border-b border-[var(--border)] relative z-10 overflow-x-clip"
      >
        <div className="max-w-[1280px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12 sm:mb-16">
            <div>
              <p className="editorial-kicker text-[var(--muted)] mb-2">04 · Trajectory</p>
              <ScrubHeading
                text="EXPERIENCE & EDUCATION"
                className="text-[clamp(1.85rem,4vw,3.5rem)]"
              />
            </div>
            <span className="editorial-kicker text-[var(--muted)]">
              {String(milestones.length).padStart(2, "0")}{" "}
              {milestones.length === 1 ? "Record" : "Records"} · Click to expand
            </span>
          </div>

          {/* Interactive Vertical Timeline Rail */}
          <div className="relative pl-7 sm:pl-10">
            {/* Continuous 1px vertical rail */}
            <div
              aria-hidden="true"
              className="absolute left-[5px] sm:left-[7px] top-3 bottom-3 w-px bg-[var(--border-strong)]"
            />

            <div
              className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]"
              onKeyDown={(e) => {
                if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
                const triggers = Array.from(
                  e.currentTarget.querySelectorAll<HTMLButtonElement>("button[aria-expanded]")
                );
                const idx = triggers.indexOf(e.target as HTMLButtonElement);
                if (idx === -1 || triggers.length === 0) return;
                e.preventDefault();
                if (e.key === "ArrowDown") triggers[(idx + 1) % triggers.length]?.focus();
                else if (e.key === "ArrowUp")
                  triggers[(idx - 1 + triggers.length) % triggers.length]?.focus();
                else if (e.key === "Home") triggers[0]?.focus();
                else if (e.key === "End") triggers[triggers.length - 1]?.focus();
              }}
            >
              {visibleMilestones.map((item, idx) => {
                const key = item.id || `milestone-${milestoneStartIdx + idx}`;
                const isOpen = expandedId === key;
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
                    ? item.desc
                        .split("\n")
                        .map((l) => l.trim())
                        .filter(Boolean)
                    : [];

                return (
                  <div key={key} className="relative">
                    {/* Circular Timeline Node (Hollow when closed -> Solid when expanded) */}
                    <span
                      aria-hidden="true"
                      className={`absolute -left-7 sm:-left-10 top-7 w-[11px] h-[11px] sm:w-[15px] sm:h-[15px] rounded-full border transition-colors duration-200 ${
                        isOpen
                          ? "bg-[var(--fg)] border-[var(--fg)]"
                          : "bg-[var(--bg)] border-[var(--border-strong)]"
                      }`}
                    />

                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : key)}
                      aria-expanded={isOpen}
                      className="w-full py-6 text-left flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 group cursor-pointer"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-8 min-w-0 flex-1">
                        <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-[var(--muted)] tabular-nums shrink-0 sm:w-[120px]">
                          {item.year || "Ongoing"}
                        </span>

                        <div className="min-w-0">
                          <h3 className="font-display text-[20px] sm:text-[24px] font-semibold leading-[1.16] tracking-[-0.02em] text-[var(--fg)] group-hover:opacity-75 transition-opacity">
                            {item.title}
                          </h3>
                          {institution && (
                            <p className="text-[14px] text-[var(--muted)] mt-1">{institution}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--surface)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                          {roleLabel}
                        </span>
                        <span className="text-[var(--muted)] group-hover:text-[var(--fg)] transition-colors">
                          {isOpen ? <Minus size={15} /> : <Plus size={15} />}
                        </span>
                      </div>
                    </button>

                    {isOpen && highlights.length > 0 && (
                      <div className="pb-6 sm:pl-[152px] pr-4">
                        <ul className="flex flex-col gap-2 text-[14px] leading-[1.68] text-[var(--muted)]">
                          {highlights.map((h, hIdx) => (
                            <li key={hIdx} className="flex items-start gap-2.5">
                              <span
                                aria-hidden="true"
                                className="font-mono text-[var(--fg)]/60 shrink-0 mt-[1px]"
                              >
                                +
                              </span>
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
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
