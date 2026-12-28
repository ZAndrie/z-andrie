"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { toSafeExternalUrl } from "@/lib/urlSafety";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export interface PortfolioItem {
  id: string;
  title: string;
  category?: string;
  subtitle: string;
  imageUrl?: string;
  projectUrl?: string;
  githubUrl?: string;
  stars?: number;
  language?: string;
  topics?: string[];
  order?: number;
}

const DEFAULT_FALLBACK_PROJECTS: PortfolioItem[] = [
  {
    id: "q1-proj-1",
    title: "GSAP Interactive Showcase",
    category: "React / GSAP",
    subtitle: "Modern React portfolio with custom timeline entrance animations and responsive motion.",
    imageUrl: "/download/Landing page.jpg",
    projectUrl: "https://z-andrie.vercel.app",
    githubUrl: "https://github.com/ZAndrie/z-andrie",
    language: "React",
  },
  {
    id: "gh-fallback-1",
    title: "Library Booking System",
    category: "PHP / Blade",
    subtitle: "Full-stack reservation and catalog indexing platform with role-based auth.",
    imageUrl: "/download/AndroidApp.jpg",
    projectUrl: "https://github.com/ZAndrie/Library-BookingSystem",
    githubUrl: "https://github.com/ZAndrie/Library-BookingSystem",
    language: "Blade",
  },
  {
    id: "gh-fallback-2",
    title: "Laptop Borrowing System",
    category: "JavaScript",
    subtitle: "Hardware asset inventory and reservation system built for university labs.",
    imageUrl: "/download/Apps.jpg",
    projectUrl: "https://github.com/ZAndrie/Laptop-Borrowing-System",
    githubUrl: "https://github.com/ZAndrie/Laptop-Borrowing-System",
    language: "JavaScript",
  },
  {
    id: "gh-fallback-3",
    title: "VaxCare",
    category: "TypeScript",
    subtitle: "Clinic immunization tracking and patient scheduling platform.",
    imageUrl: "/download/Cloud.jpg",
    projectUrl: "https://github.com/ZAndrie/VaxCare",
    githubUrl: "https://github.com/ZAndrie/VaxCare",
    language: "TypeScript",
  },
  {
    id: "gh-fallback-4",
    title: "Emblemize AI",
    category: "Python / AI",
    subtitle: "Generative brand identity and logo synthesis experiment.",
    imageUrl: "/download/LogoDesign.jpg",
    projectUrl: "https://github.com/ZAndrie/EmblemizeAI",
    githubUrl: "https://github.com/ZAndrie/EmblemizeAI",
    language: "Python",
  },
];

function getItemCategory(item: PortfolioItem): string {
  return (item.category || item.language || "Web Development").trim();
}

export default function Portfolio({
  projects = [],
  showAllByDefault = false,
}: {
  projects?: PortfolioItem[];
  showAllByDefault?: boolean;
}) {
  const allItems: PortfolioItem[] = useMemo(
    () => (projects && projects.length > 0 ? projects : DEFAULT_FALLBACK_PROJECTS),
    [projects]
  );

  // Derive clean ordered category filters directly from real portfolio items
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of allItems) {
      const cat = getItemCategory(item);
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    const sorted = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name]) => name);
    return sorted.length >= 2 ? ["All", ...sorted] : [];
  }, [allItems]);

  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [showAll, setShowAll] = useState(showAllByDefault);
  const [hoveredItem, setHoveredItem] = useState<PortfolioItem | null>(null);
  const [activeModalProject, setActiveModalProject] = useState<PortfolioItem | null>(null);
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});

  const sectionRef = useRef<HTMLElement>(null);
  const followerRef = useRef<HTMLDivElement>(null);
  const xToRef = useRef<gsap.QuickToFunc | null>(null);
  const yToRef = useRef<gsap.QuickToFunc | null>(null);
  const hasInteractedFilterRef = useRef(false);

  const filteredItems = useMemo(() => {
    if (activeCategory === "All") return allItems;
    return allItems.filter((item) => getItemCategory(item) === activeCategory);
  }, [allItems, activeCategory]);

  const visibleItems = showAll ? filteredItems : filteredItems.slice(0, 4);

  // Smooth GSAP cursor follower for the floating hover preview card
  useEffect(() => {
    const follower = followerRef.current;
    if (!follower || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      return;
    }

    xToRef.current = gsap.quickTo(follower, "x", { duration: 0.38, ease: "power3.out" });
    yToRef.current = gsap.quickTo(follower, "y", { duration: 0.38, ease: "power3.out" });

    const onMove = (e: MouseEvent) => {
      xToRef.current?.(e.clientX);
      yToRef.current?.(e.clientY);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  // Refresh ScrollTrigger when expanding/collapsing or switching category so downstream sections re-sync
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(id);
  }, [showAll, activeCategory]);

  // Modal keyboard controls (Escape to close, Left/Right arrows to browse filtered projects)
  const activeModalIndex = useMemo(() => {
    if (!activeModalProject) return -1;
    return filteredItems.findIndex((p) => p.id === activeModalProject.id);
  }, [activeModalProject, filteredItems]);

  const cycleModal = useCallback(
    (delta: number) => {
      if (filteredItems.length <= 1 || activeModalIndex < 0) return;
      const nextIdx = (activeModalIndex + delta + filteredItems.length) % filteredItems.length;
      setActiveModalProject(filteredItems[nextIdx]);
    },
    [filteredItems, activeModalIndex]
  );

  useEffect(() => {
    if (!activeModalProject) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveModalProject(null);
      else if (e.key === "ArrowRight") cycleModal(1);
      else if (e.key === "ArrowLeft") cycleModal(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeModalProject, cycleModal]);

  // Initial scroll-triggered section entrance
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-section-rule",
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.55,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 98%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-section-head",
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.42,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 98%",
              once: true,
            },
          }
        );

        const rows = gsap.utils.toArray<HTMLElement>(".gsap-work-row");
        rows.forEach((row) => {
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
    },
    { scope: sectionRef, dependencies: [allItems.length] }
  );

  // Desktop-only 1:1 scroll-locked opposing horizontal parallax (re-synced when filter/list updates)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".gsap-work-row").forEach((row, idx) => {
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
    { scope: sectionRef, dependencies: [activeCategory, visibleItems.length] }
  );

  // Crisp stagger transition when switching categories
  useGSAP(
    () => {
      if (!hasInteractedFilterRef.current) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".gsap-work-row").forEach((row, i) => {
          const inner = row.querySelector<HTMLElement>(".gsap-row-inner");
          const rule = row.querySelector<HTMLElement>(".gsap-row-rule");
          if (inner) {
            gsap.fromTo(
              inner,
              { opacity: 0, y: 16 },
              {
                opacity: 1,
                y: 0,
                duration: 0.38,
                delay: i * 0.035,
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
                duration: 0.45,
                delay: i * 0.035,
                ease: "power3.out",
                clearProps: "transform",
              }
            );
          }
        });
      });
    },
    { scope: sectionRef, dependencies: [activeCategory] }
  );

  // Smoothly reveal newly expanded rows (05+) without re-fading rows 01–04
  useGSAP(
    () => {
      if (!showAll) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const extraRows = gsap.utils.toArray<HTMLElement>(".gsap-work-row").slice(4);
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
    { scope: sectionRef, dependencies: [showAll] }
  );

  const handleCategoryChange = (category: string) => {
    if (category === activeCategory) return;
    hasInteractedFilterRef.current = true;
    setHoveredItem(null);
    setActiveCategory(category);
    setShowAll(showAllByDefault);
  };

  const activePreview = activeModalProject ? null : hoveredItem;
  const activeHasImage = Boolean(activePreview?.imageUrl) && !imgErrorMap[activePreview?.id || ""];
  const isGitHubOg = Boolean(activePreview?.imageUrl?.includes("opengraph.githubassets.com"));

  // Safe external links for the open modal
  const modalLiveUrl = activeModalProject ? toSafeExternalUrl(activeModalProject.projectUrl) : null;
  const modalGithubUrl = activeModalProject ? toSafeExternalUrl(activeModalProject.githubUrl) : null;
  const hasDistinctLiveUrl = Boolean(modalLiveUrl && modalLiveUrl !== modalGithubUrl);
  const modalHasImage =
    Boolean(activeModalProject?.imageUrl) && !imgErrorMap[activeModalProject?.id || ""];
  const modalIsGitHubOg = Boolean(
    activeModalProject?.imageUrl?.includes("opengraph.githubassets.com")
  );

  return (
    <section
      ref={sectionRef}
      id="works"
      className="pt-24 pb-16 sm:py-24 md:py-36 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10 overflow-x-clip"
    >
      {/* Floating Cursor-Following Project Preview Card (Desktop Hover Only) */}
      <div
        ref={followerRef}
        aria-hidden="true"
        className={`pointer-events-none fixed top-0 left-0 z-[920] -translate-x-1/2 -translate-y-1/2 hidden lg:block w-[320px] xl:w-[360px] aspect-[16/11] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.22)] bg-[var(--bg-elevated)] transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
          activePreview ? "opacity-100 scale-100" : "opacity-0 scale-0"
        }`}
      >
        {activePreview && activeHasImage ? (
          <Image
            key={activePreview.id}
            src={activePreview.imageUrl || "/download/Webdesign.jpg"}
            alt={activePreview.title}
            fill
            unoptimized={Boolean(activePreview.imageUrl?.startsWith("http"))}
            className={`${isGitHubOg ? "object-contain bg-white" : "object-cover"} transition-transform duration-500`}
            onError={() =>
              setImgErrorMap((prev) => ({ ...prev, [activePreview.id]: true }))
            }
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[var(--inverse-bg)] text-[var(--inverse-fg)] font-display text-3xl px-6 text-center">
            {activePreview?.title}
          </div>
        )}

        {/* Frosted Center Pill Label */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="px-5 py-2 rounded-full bg-white/80 backdrop-blur-md text-[#111111] text-[12px] tracking-[-0.01em] shadow-sm">
            Inspect build
          </span>
        </div>
      </div>

      <div className="max-w-[1160px] mx-auto">
        {/* Quiet Micro-Label + Animated Hairline */}
        <div className="relative pb-4 flex items-center justify-between text-[13px] text-[var(--muted)]">
          <span className="gsap-section-head">Selected projects</span>
          <span className="gsap-section-head tabular-nums">
            {String(filteredItems.length).padStart(2, "0")}{" "}
            {filteredItems.length === 1 ? "build" : "builds"}
          </span>
          <div
            aria-hidden="true"
            className="gsap-section-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
          />
        </div>

        {/* Minimal Monochrome Category Filter Bar */}
        {categories.length > 0 && (
          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="gsap-section-head pt-5 pb-2 flex flex-wrap items-center gap-2"
          >
            {categories.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleCategoryChange(cat)}
                  className={`min-h-[36px] px-4 rounded-full text-[12px] tracking-[0.01em] border transition-colors duration-250 cursor-pointer ${
                    isActive
                      ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] border-[var(--inverse-bg)]"
                      : "bg-transparent text-[var(--muted)] border-[var(--border)] hover:border-[var(--fg)] hover:text-[var(--fg)]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* Alternating Full-Width Editorial Rows */}
        <div className="work-list">
          {visibleItems.map((item, idx) => {
            const num = String(idx + 1).padStart(2, "0");
            const isEven = idx % 2 === 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setHoveredItem(null);
                  setActiveModalProject(item);
                }}
                onMouseEnter={() => setHoveredItem(item)}
                onMouseLeave={() => setHoveredItem((curr) => (curr?.id === item.id ? null : curr))}
                aria-label={`Inspect project: ${item.title}`}
                className="gsap-work-row work-row group relative block w-full text-left py-7 sm:py-12 md:py-14 transition-opacity duration-300 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--fg)]"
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

                  {/* Giant Solid Times New Roman Project Title */}
                  <div
                    className={`gsap-title-track min-w-0 flex-1 text-right will-change-transform ${
                      isEven ? "sm:text-right" : "sm:text-left"
                    }`}
                  >
                    <h3 className="gsap-row-title font-display text-[clamp(1.65rem,6.5vw,5.4rem)] leading-[1.04] sm:leading-[0.98] tracking-[-0.03em] text-[var(--fg)] break-words sm:truncate group-hover:italic transition-all">
                      {item.title}
                    </h3>
                    <p className="gsap-row-meta text-[13px] text-[var(--muted)] mt-2 line-clamp-2 sm:line-clamp-1">
                      {getItemCategory(item)}
                      {item.subtitle ? ` — ${item.subtitle}` : ""}
                    </p>
                  </div>
                </div>

                {/* Drawing Row Hairline */}
                <div
                  aria-hidden="true"
                  className="gsap-row-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
                />
              </button>
            );
          })}
        </div>

        {/* Centered Matte Dark Pill CTA */}
        {filteredItems.length > 4 && (
          <div className="pt-14 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              data-magnetic
              className="pill-cta min-h-[46px] cursor-pointer"
            >
              {showAll ? "Show fewer projects" : `All projects (${filteredItems.length})`}
            </button>
          </div>
        )}
      </div>

      {/* Editorial Project Case-Study Modal (Portaled to body so backdrop dims floating navbar & edge chrome) */}
      {activeModalProject &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeModalProject.title}
            onClick={() => setActiveModalProject(null)}
            className="fixed inset-0 z-[9995] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          >
            <div
              data-lenis-prevent
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[780px] max-h-[90dvh] overflow-y-auto overscroll-contain bg-[var(--bg)] text-[var(--fg)] border border-[var(--border)] p-5 sm:p-8 md:p-10 rounded-[20px] shadow-2xl flex flex-col gap-6"
            >
              {/* Header: Index + Title + Single Circular Close Button */}
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--border)]">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)] mb-2 tabular-nums">
                    {String(Math.max(1, activeModalIndex + 1)).padStart(2, "0")} /{" "}
                    {String(filteredItems.length).padStart(2, "0")} —{" "}
                    {getItemCategory(activeModalProject)}
                  </p>
                  <h3 className="font-display text-[clamp(1.8rem,4.4vw,3.1rem)] leading-[1.04] tracking-[-0.025em] break-words">
                    {activeModalProject.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModalProject(null)}
                  aria-label="Close project details"
                  className="w-11 h-11 rounded-full border border-[var(--border-strong)] flex items-center justify-center text-sm hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] transition-colors shrink-0 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Wide Visual Frame (Monochrome-harmonized preview with calm typographic base while loading) */}
              <div className="relative w-full aspect-[16/10] bg-[var(--bg-elevated)] border border-[var(--border)] overflow-hidden">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[var(--inverse-bg)] text-[var(--inverse-fg)] px-6 text-center"
                >
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] opacity-55">
                    {getItemCategory(activeModalProject)}
                  </span>
                  <span className="font-display text-[clamp(1.6rem,4vw,2.6rem)] leading-[1.08]">
                    {activeModalProject.title}
                  </span>
                </div>

                {modalHasImage && (
                  <Image
                    key={activeModalProject.id}
                    src={activeModalProject.imageUrl || "/download/Webdesign.jpg"}
                    alt={activeModalProject.title}
                    fill
                    unoptimized={Boolean(activeModalProject.imageUrl?.startsWith("http"))}
                    className={`relative z-10 ${
                      modalIsGitHubOg
                        ? "object-contain bg-[#f7f7f7] grayscale contrast-[1.04]"
                        : "object-cover"
                    }`}
                    onError={() =>
                      setImgErrorMap((prev) => ({ ...prev, [activeModalProject.id]: true }))
                    }
                  />
                )}
              </div>

              {/* Editorial Overview & Metadata */}
              <div className="space-y-5">
                {activeModalProject.subtitle && (
                  <p className="text-[15px] sm:text-[16px] leading-[1.7] text-[var(--fg)]/90">
                    {activeModalProject.subtitle}
                  </p>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-[var(--border)] text-[13px]">
                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)] mb-1">
                      Discipline
                    </span>
                    <span className="text-[var(--fg)]">{getItemCategory(activeModalProject)}</span>
                  </div>
                  {activeModalProject.language &&
                    activeModalProject.language.trim().toLowerCase() !==
                      getItemCategory(activeModalProject).toLowerCase() && (
                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)] mb-1">
                          Primary Stack
                        </span>
                        <span className="text-[var(--fg)]">{activeModalProject.language}</span>
                      </div>
                    )}
                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)] mb-1">
                      Availability
                    </span>
                    <span className="text-[var(--fg)]">
                      {hasDistinctLiveUrl ? "Live & Open Source" : "Open Source"}
                    </span>
                  </div>
                  {typeof activeModalProject.stars === "number" && activeModalProject.stars > 0 && (
                    <div>
                      <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)] mb-1">
                        GitHub Stars
                      </span>
                      <span className="text-[var(--fg)] tabular-nums">
                        {activeModalProject.stars}
                      </span>
                    </div>
                  )}
                </div>

                {activeModalProject.topics && activeModalProject.topics.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {activeModalProject.topics.slice(0, 8).map((topic) => (
                      <span
                        key={topic}
                        className="px-3 py-1 rounded-full border border-[var(--border)] text-[11px] font-mono text-[var(--muted)]"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer: Exhibition Prev/Next + Safe External Actions */}
              <div className="pt-5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
                {filteredItems.length > 1 ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => cycleModal(-1)}
                      aria-label="Previous project"
                      className="min-h-[42px] px-4 rounded-full border border-[var(--border-strong)] text-[12px] text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] transition-colors cursor-pointer"
                    >
                      ← Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => cycleModal(1)}
                      aria-label="Next project"
                      className="min-h-[42px] px-4 rounded-full border border-[var(--border-strong)] text-[12px] text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] transition-colors cursor-pointer"
                    >
                      Next →
                    </button>
                  </div>
                ) : (
                  <div />
                )}

                <div className="flex flex-wrap items-center gap-3">
                  {hasDistinctLiveUrl && modalLiveUrl && (
                    <a
                      href={modalLiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pill-cta min-h-[44px] py-2.5 px-5 text-[13px]"
                    >
                      Live preview ↗
                    </a>
                  )}
                  {modalGithubUrl && (
                    <a
                      href={modalGithubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={
                        hasDistinctLiveUrl
                          ? "min-h-[44px] inline-flex items-center px-3 text-[13px] text-[var(--fg)] underline underline-offset-4 hover:opacity-70 transition-opacity"
                          : "pill-cta min-h-[44px] py-2.5 px-5 text-[13px]"
                      }
                    >
                      View on GitHub ↗
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
