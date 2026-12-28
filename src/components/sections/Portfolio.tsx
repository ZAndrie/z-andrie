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

  // Derive ordered category filters from real portfolio items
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
  const [activeModalProject, setActiveModalProject] = useState<PortfolioItem | null>(null);
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});

  const sectionRef = useRef<HTMLElement>(null);
  const hasInteractedFilterRef = useRef(false);

  const filteredItems = useMemo(() => {
    if (activeCategory === "All") return allItems;
    return allItems.filter((item) => getItemCategory(item) === activeCategory);
  }, [allItems, activeCategory]);

  // Spotlight the top project in a full-width Flagship Banner when viewing "All"
  const showFlagship = activeCategory === "All" && filteredItems.length > 0;
  const flagshipItem = showFlagship ? filteredItems[0] : null;
  const gridPool = showFlagship ? filteredItems.slice(1) : filteredItems;
  const initialGridCount = showFlagship ? 6 : 6;
  const visibleGridItems = showAll ? gridPool : gridPool.slice(0, initialGridCount);
  const hasMoreItems = gridPool.length > initialGridCount;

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

        gsap.fromTo(
          ".gsap-flagship-card",
          { opacity: 0.15, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.56,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 94%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-project-card",
          { opacity: 0.18, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.48,
            stagger: 0.055,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: ".gsap-projects-grid",
              start: "top 96%",
              once: true,
            },
          }
        );
      });
    },
    { scope: sectionRef, dependencies: [allItems.length] }
  );

  // Crisp transition when switching categories or expanding grid
  useGSAP(
    () => {
      if (!hasInteractedFilterRef.current) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-flagship-card, .gsap-project-card",
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.36,
            stagger: 0.035,
            ease: "power3.out",
            clearProps: "transform,opacity",
          }
        );
      });
    },
    { scope: sectionRef, dependencies: [activeCategory, showAll] }
  );

  const handleCategoryChange = (category: string) => {
    if (category === activeCategory) return;
    hasInteractedFilterRef.current = true;
    setActiveCategory(category);
    setShowAll(showAllByDefault);
  };

  const handleToggleShowAll = () => {
    hasInteractedFilterRef.current = true;
    setShowAll((prev) => !prev);
  };

  // Safe external links for Flagship Banner & open modal
  const flagshipLiveUrl = flagshipItem ? toSafeExternalUrl(flagshipItem.projectUrl) : null;
  const flagshipGithubUrl = flagshipItem ? toSafeExternalUrl(flagshipItem.githubUrl) : null;
  const flagshipHasDistinctLive = Boolean(flagshipLiveUrl && flagshipLiveUrl !== flagshipGithubUrl);
  const flagshipHasImage =
    Boolean(flagshipItem?.imageUrl) && !imgErrorMap[flagshipItem?.id || ""];
  const flagshipIsGitHubOg = Boolean(
    flagshipItem?.imageUrl?.includes("opengraph.githubassets.com")
  );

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
      className="pt-20 pb-16 sm:py-24 md:py-32 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10 overflow-x-clip"
    >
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

        {/* Section Heading + Minimal Monochrome Category Filter Bar */}
        <div className="pt-8 sm:pt-10 pb-8 sm:pb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <h2 className="gsap-section-head font-display text-[clamp(2.1rem,5vw,3.6rem)] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
            Selected works.
          </h2>

          {categories.length > 0 && (
            <div
              role="tablist"
              aria-label="Filter projects by category"
              className="gsap-section-head flex flex-wrap items-center gap-2"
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
                        : "bg-[var(--bg)]/55 backdrop-blur-xs text-[var(--muted)] border-[var(--border)] hover:border-[var(--fg)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* TIER 1: Featured Flagship Project Banner */}
        {flagshipItem && (
          <article className="gsap-flagship-card group mb-10 sm:mb-12 border border-[var(--border)] hover:border-[var(--fg)]/60 bg-[var(--bg)]/70 backdrop-blur-[3px] transition-colors overflow-hidden">
            {/* Architectural Specimen Top Plate (zero collision with preview artwork) */}
            <div className="px-5 sm:px-6 py-2.5 border-b border-[var(--border)] flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              <span className="inline-flex items-center gap-2 text-[var(--fg)]">
                <span className="tabular-nums">01</span>
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <span>Featured Build</span>
              </span>
              <span>{getItemCategory(flagshipItem)}</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              {/* Wide Monochrome Showcase Frame */}
              <button
                type="button"
                onClick={() => setActiveModalProject(flagshipItem)}
                aria-label={`Inspect featured build: ${flagshipItem.title}`}
                className="relative lg:col-span-7 aspect-[16/10] lg:aspect-auto lg:min-h-[340px] bg-[var(--bg-elevated)] border-b lg:border-b-0 lg:border-r border-[var(--border)] overflow-hidden text-left cursor-pointer"
              >
                {/* Fallback Monochrome Typographic Poster */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[var(--bg-elevated)] text-[var(--fg)] px-8 text-center"
                >
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
                    {getItemCategory(flagshipItem)}
                  </span>
                  <span className="font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-[1.06]">
                    {flagshipItem.title}
                  </span>
                </div>

                {flagshipHasImage && (
                  <Image
                    src={flagshipItem.imageUrl || "/download/Webdesign.jpg"}
                    alt={flagshipItem.title}
                    fill
                    unoptimized={Boolean(flagshipItem.imageUrl?.startsWith("http"))}
                    className={`relative z-10 transition-all duration-700 ease-out ${
                      flagshipIsGitHubOg
                        ? "gh-og-img object-contain group-hover:scale-[1.02]"
                        : "object-cover grayscale contrast-[1.05] group-hover:grayscale-0 group-hover:scale-[1.03]"
                    }`}
                    onError={() =>
                      setImgErrorMap((prev) => ({ ...prev, [flagshipItem.id]: true }))
                    }
                  />
                )}
              </button>

              {/* Editorial Flagship Narrative */}
              <div className="lg:col-span-5 p-6 sm:p-8 md:p-10 flex flex-col justify-between gap-6">
                <div>
                  <span className="block font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)] mb-3">
                    {getItemCategory(flagshipItem)}
                    {flagshipItem.language &&
                    flagshipItem.language.toLowerCase() !==
                      getItemCategory(flagshipItem).toLowerCase()
                      ? ` · ${flagshipItem.language}`
                      : ""}
                  </span>

                  <button
                    type="button"
                    onClick={() => setActiveModalProject(flagshipItem)}
                    className="text-left cursor-pointer group/title"
                  >
                    <h3 className="font-display text-[clamp(2rem,3.8vw,3.1rem)] leading-[1.04] tracking-[-0.025em] text-[var(--fg)] group-hover/title:italic transition-all">
                      {flagshipItem.title}
                    </h3>
                  </button>

                  {flagshipItem.subtitle && (
                    <p className="text-[14px] sm:text-[15px] leading-[1.72] text-[var(--muted)] mt-4">
                      {flagshipItem.subtitle}
                    </p>
                  )}

                  {flagshipItem.topics && flagshipItem.topics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-5">
                      {flagshipItem.topics.slice(0, 4).map((topic) => (
                        <span
                          key={topic}
                          className="px-2.5 py-0.5 rounded-full border border-[var(--border)] font-mono text-[10px] text-[var(--muted)]"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-5 border-t border-[var(--border)] flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveModalProject(flagshipItem)}
                    data-magnetic
                    className="pill-cta min-h-[44px] py-2.5 px-5 text-[13px] cursor-pointer"
                  >
                    View case study ↗
                  </button>

                  {flagshipHasDistinctLive && flagshipLiveUrl && (
                    <a
                      href={flagshipLiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center text-[13px] text-[var(--fg)] underline underline-offset-4 hover:opacity-70 transition-opacity"
                    >
                      Live site ↗
                    </a>
                  )}
                </div>
              </div>
            </div>
          </article>
        )}

        {/* TIER 2: 3-Column Monochrome Visual Project Cards */}
        <div className="gsap-projects-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 sm:gap-8">
          {visibleGridItems.map((item, idx) => {
            const displayNum = String(showFlagship ? idx + 2 : idx + 1).padStart(2, "0");
            const hasImage = Boolean(item.imageUrl) && !imgErrorMap[item.id];
            const isGitHubOg = Boolean(item.imageUrl?.includes("opengraph.githubassets.com"));

            return (
              <article
                key={item.id}
                className="gsap-project-card group flex flex-col border border-[var(--border)] hover:border-[var(--fg)]/60 bg-[var(--bg)]/65 backdrop-blur-[2px] transition-colors overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setActiveModalProject(item)}
                  aria-label={`Inspect project: ${item.title}`}
                  className="flex flex-col flex-1 text-left cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--fg)]"
                >
                  {/* Architectural Specimen Label Plate */}
                  <div className="w-full px-4 py-2.5 border-b border-[var(--border)] flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <span className="tabular-nums text-[var(--fg)]">{displayNum}</span>
                      <span aria-hidden="true" className="opacity-40">
                        ·
                      </span>
                      <span className="truncate">{getItemCategory(item)}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-[12px] text-[var(--muted)] group-hover:text-[var(--fg)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                    >
                      ↗
                    </span>
                  </div>

                  {/* 16:10 Monochrome Preview Frame */}
                  <div className="relative w-full aspect-[16/10] bg-[var(--bg-elevated)] border-b border-[var(--border)] overflow-hidden">
                    {/* Crisp Typographic Poster Fallback (visible immediately while network images load) */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[var(--bg-elevated)] text-[var(--fg)] px-5 text-center"
                    >
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                        {getItemCategory(item)}
                      </span>
                      <span className="font-display text-[22px] leading-[1.1] line-clamp-2">
                        {item.title}
                      </span>
                    </div>

                    {hasImage && (
                      <Image
                        src={item.imageUrl || "/download/Webdesign.jpg"}
                        alt={item.title}
                        fill
                        unoptimized={Boolean(item.imageUrl?.startsWith("http"))}
                        className={`relative z-10 transition-all duration-700 ease-out ${
                          isGitHubOg
                            ? "gh-og-img object-contain group-hover:scale-[1.03]"
                            : "object-cover grayscale contrast-[1.05] group-hover:grayscale-0 group-hover:scale-[1.04]"
                        }`}
                        onError={() =>
                          setImgErrorMap((prev) => ({ ...prev, [item.id]: true }))
                        }
                      />
                    )}
                  </div>

                  {/* Card Copy */}
                  <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-3">
                    <div>
                      <h3 className="font-display text-[23px] sm:text-[25px] leading-[1.12] tracking-[-0.02em] text-[var(--fg)] group-hover:italic transition-all line-clamp-2">
                        {item.title}
                      </h3>

                      {item.subtitle && (
                        <p className="text-[13px] leading-[1.65] text-[var(--muted)] mt-2 line-clamp-2">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              </article>
            );
          })}
        </div>

        {/* Bottom Controls: Expand All Projects + Direct GitHub Archive Link */}
        <div className="pt-12 flex flex-wrap items-center justify-between gap-4">
          {hasMoreItems ? (
            <button
              type="button"
              onClick={handleToggleShowAll}
              data-magnetic
              className="pill-cta min-h-[46px] cursor-pointer"
            >
              {showAll ? "Show fewer projects" : `Show all projects (${filteredItems.length})`}
            </button>
          ) : (
            <div />
          )}

          <a
            href="https://github.com/ZAndrie"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)] hover:text-[var(--fg)] border-b border-[var(--border)] hover:border-[var(--fg)] pb-0.5 transition-colors"
          >
            <span>GitHub / ZAndrie</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>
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
                      modalIsGitHubOg ? "gh-og-img object-contain" : "object-cover"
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
