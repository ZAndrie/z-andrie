"use client";

import { useState, useMemo, useRef, useCallback } from "react";
import { ArrowUpRight } from "lucide-react";
import type { GitHubContributionData, GitHubContributionDay } from "@/lib/github";
import ScrubHeading from "@/components/ui/ScrubHeading";

interface StackRow {
  category: string;
  items: Array<{ name: string; href: string }>;
}

const STACK_ROWS: StackRow[] = [
  {
    category: "Frontend",
    items: [
      { name: "Next.js", href: "https://nextjs.org" },
      { name: "React", href: "https://react.dev" },
      { name: "TypeScript", href: "https://www.typescriptlang.org" },
      { name: "Vue.js", href: "https://vuejs.org" },
      { name: "Tailwind CSS", href: "https://tailwindcss.com" },
      { name: "GSAP", href: "https://gsap.com" },
      { name: "HTML5 & CSS3", href: "https://developer.mozilla.org" },
    ],
  },
  {
    category: "Backend",
    items: [
      { name: "Node.js", href: "https://nodejs.org" },
      { name: "PHP", href: "https://www.php.net" },
      { name: "Laravel", href: "https://laravel.com" },
      { name: "Python", href: "https://www.python.org" },
      { name: "REST APIs", href: "https://developer.mozilla.org/en-US/docs/Web/API" },
      { name: "NextAuth", href: "https://next-auth.js.org" },
    ],
  },
  {
    category: "Data & Cloud",
    items: [
      { name: "PostgreSQL", href: "https://www.postgresql.org" },
      { name: "MySQL", href: "https://www.mysql.com" },
      { name: "Supabase", href: "https://supabase.com" },
      { name: "Vercel", href: "https://vercel.com" },
      { name: "GitHub", href: "https://github.com/ZAndrie" },
    ],
  },
  {
    category: "Design & QA",
    items: [
      { name: "Figma", href: "https://www.figma.com" },
      { name: "Manual QA", href: "https://developer.mozilla.org" },
      { name: "Test Matrices", href: "https://developer.mozilla.org" },
      { name: "Git & CI", href: "https://git-scm.com" },
      { name: "Responsive Audits", href: "https://web.dev" },
    ],
  },
];

const LEVEL_DOT_STYLE: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "w-[4px] h-[4px] opacity-[0.16]",
  1: "w-[6px] h-[6px] opacity-[0.38]",
  2: "w-[7.5px] h-[7.5px] opacity-[0.60]",
  3: "w-[9px] h-[9px] opacity-[0.82]",
  4: "w-[10px] h-[10px] opacity-100",
};

function formatContributionDate(dateStr: string): string {
  if (!dateStr) return "";
  try {
    const parsed = new Date(`${dateStr}T00:00:00Z`);
    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  } catch {
    return dateStr;
  }
}

export default function StackSection({
  contributions,
}: {
  contributions?: GitHubContributionData;
}) {
  const [hoveredDay, setHoveredDay] = useState<GitHubContributionDay | null>(null);
  const cellRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const weeks = useMemo(() => {
    const days = contributions?.days || [];
    if (days.length === 0) return [];
    // Group chronologically into 7-day vertical columns (up to latest 52 weeks)
    const slice = days.slice(-364);
    const cols: GitHubContributionDay[][] = [];
    for (let i = 0; i < slice.length; i += 7) {
      cols.push(slice.slice(i, i + 7));
    }
    return cols;
  }, [contributions?.days]);

  const defaultWeek = Math.max(0, weeks.length - 1);
  const defaultDay = Math.max(0, (weeks[defaultWeek]?.length ?? 1) - 1);
  const [activeCell, setActiveCell] = useState<{ w: number; d: number }>(() => ({
    w: defaultWeek,
    d: defaultDay,
  }));

  const safeW = Math.max(0, Math.min(weeks.length - 1, activeCell.w));
  const safeD = Math.max(0, Math.min((weeks[safeW]?.length ?? 1) - 1, activeCell.d));

  const focusCell = useCallback(
    (nextW: number, nextD: number) => {
      if (weeks.length === 0) return;
      const clampedW = Math.max(0, Math.min(weeks.length - 1, nextW));
      const col = weeks[clampedW];
      if (!col || col.length === 0) return;
      const clampedD = Math.max(0, Math.min(col.length - 1, nextD));
      const targetDay = col[clampedD];

      setActiveCell({ w: clampedW, d: clampedD });
      if (targetDay) setHoveredDay(targetDay);

      const btn = cellRefs.current.get(`${clampedW}-${clampedD}`);
      if (btn) {
        btn.focus({ preventScroll: true });
        btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      }
    },
    [weeks]
  );

  const handleCellKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, wIdx: number, dIdx: number) => {
      if (weeks.length === 0) return;

      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault();
          focusCell(wIdx - 1, dIdx);
          break;
        case "ArrowRight":
          e.preventDefault();
          focusCell(wIdx + 1, dIdx);
          break;
        case "ArrowUp":
          e.preventDefault();
          if (dIdx > 0) {
            focusCell(wIdx, dIdx - 1);
          } else if (wIdx > 0) {
            focusCell(wIdx - 1, (weeks[wIdx - 1]?.length ?? 1) - 1);
          }
          break;
        case "ArrowDown":
          e.preventDefault();
          if (dIdx < (weeks[wIdx]?.length ?? 1) - 1) {
            focusCell(wIdx, dIdx + 1);
          } else if (wIdx < weeks.length - 1) {
            focusCell(wIdx + 1, 0);
          }
          break;
        case "PageUp":
          e.preventDefault();
          focusCell(wIdx - 4, dIdx);
          break;
        case "PageDown":
          e.preventDefault();
          focusCell(wIdx + 4, dIdx);
          break;
        case "Home":
          e.preventDefault();
          if (e.ctrlKey || e.metaKey) {
            focusCell(0, 0);
          } else {
            focusCell(wIdx, 0);
          }
          break;
        case "End":
          e.preventDefault();
          if (e.ctrlKey || e.metaKey) {
            const lastW = weeks.length - 1;
            focusCell(lastW, (weeks[lastW]?.length ?? 1) - 1);
          } else {
            focusCell(wIdx, (weeks[wIdx]?.length ?? 1) - 1);
          }
          break;
        default:
          break;
      }
    },
    [weeks, focusCell]
  );

  const firstDate = contributions?.days?.[0]?.date;
  const lastDate = contributions?.days?.[contributions.days.length - 1]?.date;

  return (
    <section
      id="stack"
      className="py-20 sm:py-28 md:py-32 px-5 sm:px-8 md:px-14 bg-transparent text-[var(--fg)] border-b border-[var(--border)] relative z-10 overflow-x-clip"
    >
      <div className="max-w-[1280px] mx-auto flex flex-col gap-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="editorial-kicker text-[var(--muted)] mb-2">07 · Tools &amp; Activity</p>
            <ScrubHeading text="STACK" className="text-[clamp(2rem,4.4vw,3.75rem)]" />
          </div>
          <p className="text-[14px] text-[var(--muted)] max-w-[360px] leading-relaxed">
            Core languages, frameworks, and tools I use to design, engineer, and ship software.
          </p>
        </div>

        {/* Categorized Hairline Tech Stack Definition Rows */}
        <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
          {STACK_ROWS.map((row) => (
            <div
              key={row.category}
              className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start"
            >
              <div className="md:col-span-3 pt-1">
                <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
                  {row.category}
                </span>
              </div>

              <div className="md:col-span-9 flex flex-wrap gap-2">
                {row.items.map((tech) => (
                  <a
                    key={tech.name}
                    href={tech.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] text-[13px] font-medium text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] hover:-translate-y-0.5 transition-all duration-150"
                  >
                    {tech.name}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Monochrome Dot-Matrix GitHub Contributions Card */}
        {weeks.length > 0 && (
          <div className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--card-shadow)] p-6 sm:p-8 flex flex-col gap-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                  GitHub Contributions
                </p>
                <p className="font-display text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--fg)] mt-1 tabular-nums">
                  {(contributions?.total ?? 0).toLocaleString("en-US")}{" "}
                  <span className="text-[14px] font-sans font-normal text-[var(--muted)]">
                    contributions in the last year
                  </span>
                </p>
              </div>

              <a
                href={`https://github.com/${contributions?.username || "ZAndrie"}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--fg)] hover:opacity-70 transition-opacity shrink-0"
              >
                <span>@{contributions?.username || "ZAndrie"}</span>
                <ArrowUpRight size={13} />
              </a>
            </div>

            {/* Scrollable 52-Week 2D Keyboard-Navigable Dot-Matrix Calendar Grid */}
            <div className="overflow-x-auto pb-2 no-scrollbar">
              <div
                className="inline-flex gap-[5px] sm:gap-[6px] min-w-max p-1"
                onMouseLeave={() => setHoveredDay(null)}
                role="grid"
                aria-label={`${contributions?.total ?? 0} GitHub contributions over the past year. Use arrow keys to move across days and weeks.`}
              >
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} role="row" className="flex flex-col gap-[5px] sm:gap-[6px]">
                    {week.map((day, dIdx) => {
                      const isTabStop = wIdx === safeW && dIdx === safeD;
                      const isSelected = hoveredDay?.date === day.date;
                      return (
                        <button
                          key={day.date}
                          ref={(el) => {
                            const key = `${wIdx}-${dIdx}`;
                            if (el) cellRefs.current.set(key, el);
                            else cellRefs.current.delete(key);
                          }}
                          type="button"
                          role="gridcell"
                          tabIndex={isTabStop ? 0 : -1}
                          aria-selected={isSelected}
                          onMouseEnter={() => setHoveredDay(day)}
                          onFocus={() => {
                            setActiveCell({ w: wIdx, d: dIdx });
                            setHoveredDay(day);
                          }}
                          onKeyDown={(e) => handleCellKeyDown(e, wIdx, dIdx)}
                          aria-label={`${formatContributionDate(day.date)}: ${day.count} ${
                            day.count === 1 ? "contribution" : "contributions"
                          }`}
                          className="w-[12px] h-[12px] rounded-full flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fg)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--surface)] cursor-crosshair"
                        >
                          <span
                            className={`rounded-full bg-[var(--fg)] transition-transform duration-150 ${
                              LEVEL_DOT_STYLE[day.level]
                            } ${isSelected ? "scale-125" : ""}`}
                          />
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Readout & Legend */}
            <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-[var(--muted)]">
              <span className="tabular-nums">
                {hoveredDay
                  ? `${formatContributionDate(hoveredDay.date)} · ${hoveredDay.count} ${
                      hoveredDay.count === 1 ? "contribution" : "contributions"
                    }`
                  : firstDate && lastDate
                  ? `${formatContributionDate(firstDate)} — ${formatContributionDate(lastDate)} · Arrow keys supported`
                  : "Hover or use arrow keys to inspect daily commits"}
              </span>

              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.12em]">
                <span>Less</span>
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {([0, 1, 2, 3, 4] as const).map((lvl) => (
                    <span
                      key={lvl}
                      className="w-[11px] h-[11px] flex items-center justify-center"
                    >
                      <span className={`rounded-full bg-[var(--fg)] ${LEVEL_DOT_STYLE[lvl]}`} />
                    </span>
                  ))}
                </div>
                <span>More</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
