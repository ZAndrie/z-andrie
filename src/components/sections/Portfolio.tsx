"use client";

import { useState, useRef, useEffect, useLayoutEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Plus, Minus, ExternalLink, Code2 } from "lucide-react";
import {
  buildLiveSitePreviewUrl,
  getDeployedSiteUrl,
  getDisplayHost,
  toSafeExternalUrl,
} from "@/lib/urlSafety";
import Pagination from "@/components/ui/Pagination";
import ScrubHeading from "@/components/ui/ScrubHeading";
import { anchorSectionOnPageChange, getLenis, scrollToTarget } from "@/lib/smoothScroll";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import gsap from "gsap";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export interface PortfolioItem {
  id: string;
  title: string;
  category?: string;
  subtitle: string;
  imageUrl?: string;
  projectUrl?: string;
  githubUrl?: string;
  ownership?: "owner" | "collaborator";
  position?: string;
  stars?: number;
  language?: string;
  topics?: string[];
  order?: number;
}

const DEFAULT_FALLBACK_PROJECTS: PortfolioItem[] = [
  {
    id: "q1-proj-1",
    title: "Allocat",
    category: "TypeScript",
    subtitle:
      "Offline-first personal finance web app that separates everyday spending, locked savings, bills, and shared group funds in one workspace.",
    imageUrl: "/download/Landing page.jpg",
    projectUrl: "https://allocat-ph.vercel.app",
    githubUrl: "https://github.com/ZAndrie/Allocat",
    language: "TypeScript",
  },
];

function buildProjectDetails(item: PortfolioItem, deployedUrl: string | null) {
  const categoryParts = (item.category || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const stack = [...categoryParts, item.language, ...(item.topics || [])]
    .filter((v): v is string => Boolean(v && v.trim()))
    .filter((v, idx, arr) => arr.findIndex((x) => x.toLowerCase() === v.toLowerCase()) === idx)
    .slice(0, 6);

  const delivery = deployedUrl
    ? `Live production deployment at ${getDisplayHost(deployedUrl)}`
    : "Open-source engineering build published on GitHub";

  const ownershipLabel = item.ownership === "collaborator" ? "Collaborator" : "Owner";
  const customPosition = (item.position || "").trim();
  const role = customPosition
    ? `${customPosition} · ${ownershipLabel}`
    : item.category?.toLowerCase().includes("ui") || item.category?.toLowerCase().includes("design")
    ? `Product Design & Frontend Engineering · ${ownershipLabel}`
    : `Full-Stack Architecture, UI Implementation & QA · ${ownershipLabel}`;

  return { stack, delivery, role, ownershipLabel, customPosition };
}

export default function Portfolio({
  projects = [],
  showAllByDefault = false,
}: {
  projects?: PortfolioItem[];
  showAllByDefault?: boolean;
}) {
  const allItems: PortfolioItem[] =
    projects && projects.length > 0 ? projects : DEFAULT_FALLBACK_PROJECTS;
  const count = allItems.length;

  const sectionRef = useRef<HTMLElement>(null);
  const desktopRunwayRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const mobileTrackRef = useRef<HTMLDivElement>(null);

  // Active slide index (synced from desktop vertical scroll OR mobile horizontal scroll)
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const [behindOpen, setBehindOpen] = useState(false);
  const [summaryExpanded, setSummaryExpanded] = useState(false);

  // Archive Grid state (/works standalone page)
  const perPage = 6;
  const totalPages = Math.max(1, Math.ceil(count / perPage));
  const [page, setPage] = useState(1);
  const hasPaginatedRef = useRef(false);

  // Live website snapshot state
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});
  const [liveErrorMap, setLiveErrorMap] = useState<Record<string, boolean>>({});
  const [liveHeightMap, setLiveHeightMap] = useState<Record<string, number>>({});
  const [liveGeneratingMap, setLiveGeneratingMap] = useState<Record<string, boolean>>({});

  const safeIndex = Math.max(0, Math.min(count - 1, activeIndex));
  const activeItem = allItems[safeIndex] || allItems[0];

  useEffect(() => {
    setSummaryExpanded(false);
    setBehindOpen(false);
  }, [safeIndex]);

  // Preload live deployed screenshots across all visible projects so scroll transitions have 0ms pop-in
  useEffect(() => {
    if (typeof window === "undefined") return;
    const targets = showAllByDefault
      ? allItems.slice((page - 1) * perPage, page * perPage)
      : allItems;

    const timers: number[] = [];

    for (const item of targets) {
      const liveUrl = getDeployedSiteUrl(item.projectUrl, item.githubUrl);
      if (!liveUrl || liveErrorMap[item.id]) continue;

      const preloader = new window.Image();
      preloader.decoding = "async";
      preloader.onload = () => {
        if (preloader.naturalWidth > 0 && preloader.naturalWidth <= 420) {
          setLiveGeneratingMap((prev) => ({ ...prev, [item.id]: true }));
          const t = window.setTimeout(() => {
            const retryImg = new window.Image();
            retryImg.onload = () => {
              if (retryImg.naturalWidth > 420) {
                setLiveHeightMap((prev) => ({ ...prev, [item.id]: 881 }));
                setLiveGeneratingMap((prev) => ({ ...prev, [item.id]: false }));
              }
            };
            retryImg.src = buildLiveSitePreviewUrl(liveUrl, 881);
          }, 5000);
          timers.push(t);
        } else if (preloader.naturalWidth > 420) {
          setLiveGeneratingMap((prev) =>
            prev[item.id] ? { ...prev, [item.id]: false } : prev
          );
        }
      };
      preloader.src = buildLiveSitePreviewUrl(liveUrl, liveHeightMap[item.id] ?? 880);
    }

    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, showAllByDefault, count]);

  // Desktop 1:1 scroll-driven 3D carousel engine (zero React re-renders per scroll pixel!)
  useEffect(() => {
    if (showAllByDefault || typeof window === "undefined" || count <= 1) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId: number | null = null;

    const applyCarouselFrame = () => {
      rafId = null;
      const runway = desktopRunwayRef.current;
      if (!runway) return;
      if (window.innerWidth < 1024) return;

      const rect = runway.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      const floatIdx = progress * (count - 1);

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(
          1 / count,
          (floatIdx + 1) / count
        ).toFixed(4)})`;
      }

      for (let i = 0; i < count; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        const delta = i - floatIdx;
        const abs = Math.abs(delta);

        if (abs > 2.35) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          el.style.visibility = "hidden";
          continue;
        }

        el.style.visibility = "visible";
        const txPct = delta * 54;
        const tz = reducedMotion ? 0 : -abs * 110;
        const rotY = reducedMotion ? 0 : Math.max(-20, Math.min(20, -delta * 14));
        const scale = Math.max(0.74, 1 - abs * 0.13);
        // Keep the foreground card 100% solid opaque (no ghost bleed-through),
        // tapering opacity only as cards recede into the side slots.
        const opacity = abs <= 0.55 ? 1 : Math.max(0, 1 - (abs - 0.55) * 0.95);

        el.style.transform = `translate3d(${txPct.toFixed(2)}%, 0px, ${tz.toFixed(
          1
        )}px) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(Math.round(50 - abs * 10));
        el.style.pointerEvents = abs < 1.35 ? "auto" : "none";
      }

      const nearest = Math.max(0, Math.min(count - 1, Math.round(floatIdx)));
      if (nearest !== activeIndexRef.current) {
        activeIndexRef.current = nearest;
        setActiveIndex(nearest);
        setBehindOpen(false);
      }
    };

    const scheduleFrame = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(applyCarouselFrame);
      }
    };

    applyCarouselFrame();
    window.addEventListener("scroll", scheduleFrame, { passive: true });
    window.addEventListener("resize", scheduleFrame, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleFrame);
      window.removeEventListener("resize", scheduleFrame);
    };
  }, [showAllByDefault, count]);

  // Smoothly scroll the desktop runway (or mobile horizontal track) when clicking a thumbnail or side card
  const scrollToProjectIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(count - 1, idx));
      setBehindOpen(false);

      if (typeof window !== "undefined" && window.innerWidth >= 1024 && desktopRunwayRef.current) {
        const runway = desktopRunwayRef.current;
        const rect = runway.getBoundingClientRect();
        const runwayTop = rect.top + window.scrollY;
        const scrollable = Math.max(1, rect.height - window.innerHeight);
        const targetY =
          count <= 1 ? runwayTop : runwayTop + (clamped / (count - 1)) * scrollable;
        scrollToTarget(Math.round(targetY), { duration: 0.48 });
        return;
      }

      // Mobile / Tablet: scroll horizontal snap carousel directly to slide
      const track = mobileTrackRef.current;
      if (track) {
        const slide = track.children[clamped] as HTMLElement | undefined;
        if (slide) {
          track.scrollTo({ left: slide.offsetLeft, behavior: "smooth" });
        }
      }
      activeIndexRef.current = clamped;
      setActiveIndex(clamped);
    },
    [count]
  );

  // Mobile horizontal scroll listener syncing active project spec panel
  const handleMobileTrackScroll = useCallback(() => {
    const track = mobileTrackRef.current;
    if (!track || count <= 1) return;
    const width = track.clientWidth || 1;
    const idx = Math.max(0, Math.min(count - 1, Math.round(track.scrollLeft / width)));
    if (idx !== activeIndexRef.current) {
      activeIndexRef.current = idx;
      setActiveIndex(idx);
      setBehindOpen(false);
    }
  }, [count]);

  // Keyboard navigation (`ArrowLeft` / `ArrowRight` / `Home` / `End`) when #works carousel is active in view
  useEffect(() => {
    if (showAllByDefault || typeof window === "undefined" || count <= 1) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest("input, textarea, select, [contenteditable='true'], [role='dialog'], [role='grid'], nav[aria-label='Primary Navigation'], nav[aria-label='Pagination']")
      ) {
        return;
      }

      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const inView =
        rect.top <= window.innerHeight * 0.35 && rect.bottom >= window.innerHeight * 0.55;
      const isFocusedInside = Boolean(target && section.contains(target));
      if (!inView && !isFocusedInside) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        scrollToProjectIndex(activeIndexRef.current + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        scrollToProjectIndex(activeIndexRef.current - 1);
      } else if (isFocusedInside && e.key === "Home") {
        e.preventDefault();
        scrollToProjectIndex(0);
      } else if (isFocusedInside && e.key === "End") {
        e.preventDefault();
        scrollToProjectIndex(count - 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showAllByDefault, count, scrollToProjectIndex]);

  useIsomorphicLayoutEffect(() => {
    if (!showAllByDefault || !hasPaginatedRef.current) return;
    anchorSectionOnPageChange(sectionRef.current, "works");
  }, [page, showAllByDefault]);

  useEffect(() => {
    if (!showAllByDefault || !hasPaginatedRef.current) return;
    const timer = window.setTimeout(() => {
      getLenis()?.resize();
      ScrollTrigger.refresh();
    }, 220);
    return () => window.clearTimeout(timer);
  }, [page, showAllByDefault]);

  const renderCardMedia = (item: PortfolioItem, compact = false) => {
    const deployedUrl = getDeployedSiteUrl(item.projectUrl, item.githubUrl);
    const useLive = Boolean(
      deployedUrl && !liveErrorMap[item.id] && !liveGeneratingMap[item.id]
    );
    const liveSrc = deployedUrl
      ? buildLiveSitePreviewUrl(deployedUrl, liveHeightMap[item.id] ?? 880)
      : null;
    const hasImage = Boolean(item.imageUrl) && !imgErrorMap[item.id];
    const isGitHubOg = Boolean(item.imageUrl?.includes("opengraph.githubassets.com"));

    if (useLive && liveSrc) {
      return (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={liveSrc}
          alt={`${item.title} live website`}
          decoding="async"
          className="w-full h-full object-cover object-top"
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth > 0 && e.currentTarget.naturalWidth <= 420) {
              setLiveGeneratingMap((prev) => ({ ...prev, [item.id]: true }));
            }
          }}
          onError={() => setLiveErrorMap((prev) => ({ ...prev, [item.id]: true }))}
        />
      );
    }

    if (hasImage && item.imageUrl) {
      return (
        <Image
          src={item.imageUrl}
          alt={item.title}
          fill
          unoptimized={item.imageUrl.startsWith("http")}
          className={isGitHubOg ? "object-contain bg-white" : "object-cover"}
          onError={() => setImgErrorMap((prev) => ({ ...prev, [item.id]: true }))}
        />
      );
    }

    return (
      <div className="w-full h-full flex items-center justify-center bg-[var(--bg-subtle)] text-[var(--fg)] font-display text-center px-4">
        <span className={compact ? "text-[11px] truncate" : "text-2xl sm:text-3xl"}>
          {item.title}
        </span>
      </div>
    );
  };

  // ── STANDALONE ARCHIVE MODE (`/works`) ──
  if (showAllByDefault) {
    const safePage = Math.min(page, totalPages);
    const startIdx = (safePage - 1) * perPage;
    const visibleItems = allItems.slice(startIdx, startIdx + perPage);

    return (
      <section
        ref={sectionRef}
        id="works"
        className="py-20 sm:py-28 px-5 sm:px-8 md:px-14 bg-transparent text-[var(--fg)] relative z-10"
      >
        <div className="max-w-[1280px] mx-auto">
          <div className="pb-6 mb-12 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="editorial-kicker text-[var(--muted)] mb-2">Archive · All Builds</p>
              <ScrubHeading
                as="h1"
                text="ALL PROJECTS"
                className="text-[clamp(2.2rem,5vw,4rem)]"
              />
            </div>
            <span className="editorial-kicker text-[var(--muted)]">
              {String(count).padStart(2, "0")} Shipped
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {visibleItems.map((item, idx) => {
              const globalNum = String(startIdx + idx + 1).padStart(2, "0");
              const deployedUrl = getDeployedSiteUrl(item.projectUrl, item.githubUrl);
              const primaryHref =
                deployedUrl ||
                toSafeExternalUrl(item.githubUrl) ||
                toSafeExternalUrl(item.projectUrl);
              const githubHref = toSafeExternalUrl(item.githubUrl);

              return (
                <article
                  key={item.id}
                  className="group rounded-2xl border border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--card-shadow)] flex flex-col overflow-hidden transition-colors"
                >
                  <div className="h-8 px-3 border-b border-[var(--border)] bg-[var(--bg)] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span className="w-2 h-2 rounded-full border border-[var(--border-strong)]" />
                      <span className="w-2 h-2 rounded-full border border-[var(--border-strong)]" />
                      <span className="w-2 h-2 rounded-full border border-[var(--border-strong)]" />
                    </div>
                    <span className="font-mono text-[10px] text-[var(--muted)] truncate">
                      {deployedUrl ? getDisplayHost(deployedUrl) : item.category || "Repository"}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--subtle)]">{globalNum}</span>
                  </div>

                  <div className="relative w-full aspect-[16/10] bg-[var(--bg-subtle)] overflow-hidden">
                    {renderCardMedia(item)}
                  </div>

                  <div className="p-6 flex flex-col flex-1 justify-between gap-5">
                    <div>
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)] mb-2">
                        <span>{item.category || item.language || "Web Build"}</span>
                        <span>{deployedUrl ? "Live" : "Source"}</span>
                      </div>
                      <h2 className="font-display text-[24px] sm:text-[26px] leading-[1.12] tracking-[-0.02em] text-[var(--fg)]">
                        {item.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-mono text-[10px] uppercase tracking-[0.12em] border ${
                            item.ownership === "collaborator"
                              ? "border-[var(--fg)]/45 bg-[var(--bg)] text-[var(--fg)]"
                              : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]"
                          }`}
                        >
                          {item.ownership === "collaborator" ? "Collaborator" : "Owner"}
                        </span>
                        {item.position && (
                          <span className="font-mono text-[10px] uppercase tracking-[0.11em] text-[var(--fg)]/80">
                            {item.position}
                          </span>
                        )}
                      </div>
                      <p className="text-[14px] text-[var(--muted)] leading-[1.65] mt-2.5">
                        {item.subtitle}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center gap-3">
                      {deployedUrl && (
                        <a
                          href={deployedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-studio-primary py-2.5 px-4 text-[11px]"
                        >
                          <span>Visit live</span>
                          <ArrowUpRight size={13} />
                        </a>
                      )}
                      {(githubHref || primaryHref) && (
                        <a
                          href={githubHref || primaryHref || "#works"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-studio-ghost py-2.5 px-4 text-[11px]"
                        >
                          <span>{deployedUrl ? "Source" : "View project"}</span>
                          <ArrowUpRight size={13} />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={count}
            itemLabel={count === 1 ? "project" : "projects"}
            onPageChange={(nextPage) => {
              hasPaginatedRef.current = true;
              setPage(nextPage);
            }}
          />
        </div>
      </section>
    );
  }

  // ── HOMEPAGE SCROLL-DRIVEN 3D CAROUSEL (`#works`) ──
  const activeDeployedUrl = getDeployedSiteUrl(activeItem.projectUrl, activeItem.githubUrl);
  const activeGithubUrl = toSafeExternalUrl(activeItem.githubUrl);
  const details = buildProjectDetails(activeItem, activeDeployedUrl);
  // Generous yet snappy scroll runway on desktop (~48vh per project transition)
  const desktopRunwayVh = 100 + Math.max(0, count - 1) * 48;

  const renderProjectSpecPanel = () => (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--border)] font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
        <span className="tabular-nums">
          Project{" "}
          <strong className="text-[var(--fg)] font-medium">
            {String(safeIndex + 1).padStart(2, "0")}
          </strong>{" "}
          / {String(count).padStart(2, "0")}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[var(--fg)]">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              activeDeployedUrl ? "bg-[var(--fg)]" : "bg-[var(--muted)]"
            }`}
          />
          {activeDeployedUrl ? "Live deployment" : "Open source"}
        </span>
      </div>

      <div key={activeItem.id} className="transition-opacity duration-200">
        <div className="flex flex-wrap items-center gap-2 mb-2.5">
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-mono text-[10px] uppercase tracking-[0.13em] border ${
              activeItem.ownership === "collaborator"
                ? "border-[var(--fg)]/50 bg-[var(--surface)] text-[var(--fg)]"
                : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)]"
            }`}
          >
            {details.ownershipLabel}
          </span>
          {details.customPosition && (
            <span className="font-mono text-[11px] uppercase tracking-[0.11em] text-[var(--fg)]/80">
              · {details.customPosition}
            </span>
          )}
        </div>

        <h3 className="font-display text-[clamp(1.55rem,2.4vw,2.25rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-[var(--fg)]">
          {activeItem.title}
        </h3>

        <div className="mt-2.5">
          <p
            className={`text-[14px] sm:text-[15px] leading-[1.6] text-[var(--muted)] ${
              !summaryExpanded && activeItem.subtitle.length > 180 ? "line-clamp-4" : ""
            }`}
          >
            {activeItem.subtitle}
          </p>
          {activeItem.subtitle.length > 180 && (
            <button
              type="button"
              onClick={() => setSummaryExpanded((v) => !v)}
              className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg)] hover:opacity-70 transition-opacity cursor-pointer"
            >
              {summaryExpanded ? "Show less −" : "Read more +"}
            </button>
          )}
        </div>
      </div>

      {details.stack.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {details.stack.map((tag) => (
            <span
              key={tag}
              className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--fg)]/85"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-0.5">
        {activeDeployedUrl && (
          <a
            href={activeDeployedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-studio-primary"
          >
            <ExternalLink size={13} />
            <span>Visit live site</span>
          </a>
        )}
        {activeGithubUrl && (
          <a
            href={activeGithubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={activeDeployedUrl ? "btn-studio-ghost" : "btn-studio-primary"}
          >
            <Code2 size={13} />
            <span>Source code</span>
          </a>
        )}
      </div>

      {/* Expandable '+ BEHIND THE BUILD' Accordion */}
      <div className="border-t border-b border-[var(--border)]">
        <button
          type="button"
          onClick={() => setBehindOpen((v) => !v)}
          aria-expanded={behindOpen}
          className="w-full py-3 flex items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--fg)] hover:opacity-75 transition-opacity cursor-pointer"
        >
          <span>Behind the build</span>
          {behindOpen ? <Minus size={14} /> : <Plus size={14} />}
        </button>

        {behindOpen && (
          <dl className="pb-3.5 pt-1 flex flex-col gap-2.5 text-[13px] border-t border-[var(--border)]/60">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--subtle)] mb-0.5">
                Role &amp; Focus
              </dt>
              <dd className="text-[var(--fg)]/90 leading-relaxed">{details.role}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--subtle)] mb-0.5">
                Delivery
              </dt>
              <dd className="text-[var(--fg)]/90 leading-relaxed">{details.delivery}</dd>
            </div>
          </dl>
        )}
      </div>
    </div>
  );

  return (
    <section
      ref={sectionRef}
      id="works"
      className="bg-transparent text-[var(--fg)] border-b border-[var(--border)] relative z-10 overflow-x-clip"
    >
      {/* ── DESKTOP (`>= 1024px`): STICKY SCROLL-DRIVEN 3D CAROUSEL ── */}
      <div
        ref={desktopRunwayRef}
        className="hidden lg:block relative w-full"
        style={{ height: `${desktopRunwayVh}vh` }}
      >
        <div className="sticky top-0 h-[100svh] w-full flex flex-col justify-between gap-3 pl-20 pr-12 xl:px-16 pt-20 xl:pt-24 pb-6 xl:pb-8 overflow-hidden">
          {/* Top Header */}
          <div className="w-full max-w-[1280px] mx-auto shrink-0 flex items-end justify-between gap-6">
            <div>
              <p className="editorial-kicker text-[var(--muted)] mb-1">01 · Featured Builds</p>
              <ScrubHeading
                text="SELECTED WORK"
                className="text-[clamp(1.8rem,3.2vw,3.15rem)]"
              />
            </div>

            <div className="flex items-center gap-6">
              <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
                Scroll to glide ·{" "}
                <strong className="text-[var(--fg)] font-medium tabular-nums">
                  {String(safeIndex + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                </strong>
              </span>
              <Link
                href="/works"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--border-strong)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg)] transition-colors"
              >
                <span>See all ({count})</span>
                <ArrowRight size={12} />
              </Link>
            </div>
          </div>

          {/* Middle 2-Column Scroll-Synced Carousel Stage */}
          <div className="w-full max-w-[1280px] mx-auto flex-1 min-h-0 grid grid-cols-12 gap-8 xl:gap-12 items-center">
            {/* LEFT: Clipped & Edge-Faded 3D Horizontal Carousel driven directly by vertical scroll */}
            <div className="col-span-7 relative">
              <div
                aria-label="Scroll-driven project carousel. Use Left and Right arrow keys to browse, Enter to open."
                role="region"
                aria-roledescription="carousel"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    const openUrl =
                      activeDeployedUrl || activeGithubUrl || toSafeExternalUrl(activeItem.projectUrl);
                    if (openUrl) {
                      e.preventDefault();
                      window.open(openUrl, "_blank", "noopener,noreferrer");
                    }
                  }
                }}
                className="relative w-full h-[min(48vh,400px)] flex items-center justify-center overflow-hidden rounded-2xl"
                style={{
                  perspective: "1400px",
                  WebkitMaskImage:
                    "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
                  maskImage:
                    "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
                }}
              >
                {allItems.map((item, idx) => {
                  const deployed = getDeployedSiteUrl(item.projectUrl, item.githubUrl);
                  const openUrl =
                    deployed ||
                    toSafeExternalUrl(item.githubUrl) ||
                    toSafeExternalUrl(item.projectUrl);
                  const isActive = idx === safeIndex;

                  return (
                    <div
                      key={item.id}
                      ref={(el) => {
                        cardRefs.current[idx] = el;
                      }}
                      data-cursor={isActive ? (deployed ? "LIVE ↗" : "REPO ↗") : "FOCUS"}
                      onClick={() => {
                        if (!isActive) {
                          scrollToProjectIndex(idx);
                        } else if (openUrl) {
                          window.open(openUrl, "_blank", "noopener,noreferrer");
                        }
                      }}
                      style={{
                        width: "min(78%, 545px, 66vh)",
                        opacity: idx === 0 ? 1 : idx === 1 ? 0.57 : 0,
                        transform:
                          idx === 0
                            ? "translate3d(0%, 0px, 0px) rotateY(0deg) scale(1)"
                            : idx === 1
                            ? "translate3d(54%, 0px, -110px) rotateY(-14deg) scale(0.87)"
                            : "translate3d(108%, 0px, -220px) rotateY(-20deg) scale(0.74)",
                        zIndex: idx === 0 ? 50 : idx === 1 ? 40 : 10,
                      }}
                      className={`absolute aspect-[16/10] rounded-2xl border bg-[var(--surface)] flex flex-col overflow-hidden will-change-[transform,opacity] cursor-pointer ${
                        isActive
                          ? "border-[var(--border-strong)] shadow-[0_18px_42px_rgba(0,0,0,0.38)]"
                          : "border-[var(--border)]"
                      }`}
                    >
                      {/* Minimal Monochrome Studio Window Bar */}
                      <div className="h-8 shrink-0 px-3.5 border-b border-[var(--border)] bg-[var(--bg)] flex items-center justify-between gap-2 select-none">
                        <div className="flex items-center gap-1.5" aria-hidden="true">
                          <span className="w-2 h-2 rounded-full border border-[var(--border-strong)]" />
                          <span className="w-2 h-2 rounded-full border border-[var(--border-strong)]" />
                          <span className="w-2 h-2 rounded-full border border-[var(--border-strong)]" />
                        </div>
                        <span className="font-mono text-[10px] tracking-[0.04em] text-[var(--muted)] truncate">
                          {deployed
                            ? getDisplayHost(deployed)
                            : item.githubUrl
                            ? item.githubUrl.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")
                            : `github.com/ZAndrie/${item.title.replace(/\s+/g, "-")}`}
                        </span>
                        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--subtle)] shrink-0">
                          {deployed ? "LIVE" : "REPO"}
                        </span>
                      </div>

                      <div className="relative flex-1 bg-[var(--bg-subtle)] overflow-hidden">
                        {renderCardMedia(item)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT: Active Project Spec Panel */}
            <div
              data-lenis-prevent={summaryExpanded || behindOpen ? "" : undefined}
              className="col-span-5 relative z-20 max-h-full overflow-y-auto pr-1"
            >
              {renderProjectSpecPanel()}
            </div>
          </div>

          {/* Bottom Hairline Progress Scrubber + Clickable Thumbnail Strip */}
          <div className="w-full max-w-[1280px] mx-auto shrink-0 flex flex-col gap-3">
            {/* Continuous Hairline Carousel Progress Track */}
            <div className="w-full h-[2px] rounded-full bg-[var(--border)] overflow-hidden">
              <div
                ref={progressBarRef}
                className="h-full w-full bg-[var(--fg)] origin-left will-change-transform"
                style={{ transform: `scaleX(${(1 / Math.max(1, count)).toFixed(4)})` }}
              />
            </div>

            {count > 1 && (
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                  {allItems.map((item, idx) => {
                    const isCurrent = idx === safeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => scrollToProjectIndex(idx)}
                        aria-label={`Jump to ${item.title}`}
                        title={item.title}
                        className={`relative shrink-0 w-[64px] aspect-[16/10] rounded-lg overflow-hidden border transition-all duration-200 cursor-pointer ${
                          isCurrent
                            ? "border-[var(--fg)] opacity-100"
                            : "border-[var(--border)] opacity-40 hover:opacity-80"
                        }`}
                      >
                        {renderCardMedia(item, true)}
                      </button>
                    );
                  })}
                </div>

                <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--subtle)] shrink-0 pr-14 2xl:pr-0">
                  Scroll or ← / → to glide
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── MOBILE & TABLET (`< 1024px`): NATIVE SWIPE-SCROLL SNAP CAROUSEL ── */}
      <div className="lg:hidden py-20 sm:py-24 px-5 sm:px-8">
        <div className="max-w-[780px] mx-auto flex flex-col gap-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="editorial-kicker text-[var(--muted)] mb-2">01 · Featured Builds</p>
              <ScrubHeading
                text="SELECTED WORK"
                className="text-[clamp(2rem,8vw,3rem)]"
              />
            </div>
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
              Swipe to explore · {String(safeIndex + 1).padStart(2, "0")} /{" "}
              {String(count).padStart(2, "0")}
            </span>
          </div>

          {/* Horizontal Scroll-Snap Track */}
          <div
            ref={mobileTrackRef}
            onScroll={handleMobileTrackScroll}
            className="flex overflow-x-auto snap-x snap-mandatory gap-4 no-scrollbar -mx-5 px-5 sm:-mx-8 sm:px-8"
          >
            {allItems.map((item) => {
              const deployed = getDeployedSiteUrl(item.projectUrl, item.githubUrl);
              const openUrl =
                deployed ||
                toSafeExternalUrl(item.githubUrl) ||
                toSafeExternalUrl(item.projectUrl);

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (openUrl) window.open(openUrl, "_blank", "noopener,noreferrer");
                  }}
                  className="snap-center shrink-0 w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--card-shadow)] flex flex-col overflow-hidden cursor-pointer"
                >
                  <div className="h-8 px-3 border-b border-[var(--border)] bg-[var(--bg)] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span className="w-2 h-2 rounded-full border border-[var(--border-strong)]" />
                      <span className="w-2 h-2 rounded-full border border-[var(--border-strong)]" />
                      <span className="w-2 h-2 rounded-full border border-[var(--border-strong)]" />
                    </div>
                    <span className="font-mono text-[10px] text-[var(--muted)] truncate">
                      {deployed ? getDisplayHost(deployed) : item.title}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--subtle)]">
                      {deployed ? "LIVE" : "REPO"}
                    </span>
                  </div>
                  <div className="relative w-full aspect-[16/10] bg-[var(--bg-subtle)] overflow-hidden">
                    {renderCardMedia(item)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Clickable Dots Strip */}
          {count > 1 && (
            <div className="flex items-center justify-center gap-2">
              {allItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToProjectIndex(idx)}
                  aria-label={`Show ${item.title}`}
                  className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                    idx === safeIndex ? "w-7 bg-[var(--fg)]" : "w-1.5 bg-[var(--border-strong)]"
                  }`}
                />
              ))}
            </div>
          )}

          {renderProjectSpecPanel()}

          <div className="pt-2 flex justify-center">
            <Link
              href="/works"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-[var(--border-strong)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--fg)] transition-colors"
            >
              <span>See all projects ({count})</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
