"use client";

import { useState, useRef, useEffect, useLayoutEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus, Minus, ExternalLink, Code2 } from "lucide-react";
import {
  buildLiveSitePreviewUrl,
  getDeployedSiteUrl,
  getDisplayHost,
  toSafeExternalUrl,
} from "@/lib/urlSafety";
import Pagination from "@/components/ui/Pagination";
import ScrubHeading from "@/components/ui/ScrubHeading";
import { anchorSectionOnPageChange, getLenis } from "@/lib/smoothScroll";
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
  const stack = [item.category, item.language, ...(item.topics || [])]
    .filter((v): v is string => Boolean(v && v.trim()))
    .filter((v, idx, arr) => arr.findIndex((x) => x.toLowerCase() === v.toLowerCase()) === idx)
    .slice(0, 6);

  const delivery = deployedUrl
    ? `Live production deployment at ${getDisplayHost(deployedUrl)}`
    : "Open-source engineering build published on GitHub";

  const role =
    item.category?.toLowerCase().includes("ui") || item.category?.toLowerCase().includes("design")
      ? "Product Design & Frontend Engineering"
      : "Full-Stack Architecture, UI Implementation & QA";

  return { stack, delivery, role };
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

  const sectionRef = useRef<HTMLElement>(null);
  const touchStartXRef = useRef<number | null>(null);

  // Interactive Deck state (Homepage showcase)
  const [activeIndex, setActiveIndex] = useState(0);
  const [behindOpen, setBehindOpen] = useState(false);

  // Archive Grid state (/works standalone page)
  const perPage = 6;
  const totalPages = Math.max(1, Math.ceil(allItems.length / perPage));
  const [page, setPage] = useState(1);
  const hasPaginatedRef = useRef(false);

  // Live website snapshot state
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});
  const [liveErrorMap, setLiveErrorMap] = useState<Record<string, boolean>>({});
  const [liveHeightMap, setLiveHeightMap] = useState<Record<string, number>>({});
  const [liveGeneratingMap, setLiveGeneratingMap] = useState<Record<string, boolean>>({});

  const safeIndex = activeIndex % allItems.length;
  const activeItem = allItems[safeIndex] || allItems[0];
  const prevIndex = (safeIndex - 1 + allItems.length) % allItems.length;
  const nextIndex = (safeIndex + 1) % allItems.length;

  // Preload live deployed screenshots for active & adjacent cards so deck flips feel instant
  useEffect(() => {
    if (typeof window === "undefined") return;
    const targets = showAllByDefault
      ? allItems.slice((page - 1) * perPage, page * perPage)
      : [allItems[safeIndex], allItems[nextIndex], allItems[prevIndex]].filter(Boolean);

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
  }, [safeIndex, page, showAllByDefault, allItems.length]);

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

  const goPrev = useCallback(() => {
    setBehindOpen(false);
    setActiveIndex((curr) => (curr - 1 + allItems.length) % allItems.length);
  }, [allItems.length]);

  const goNext = useCallback(() => {
    setBehindOpen(false);
    setActiveIndex((curr) => (curr + 1) % allItems.length);
  }, [allItems.length]);

  const selectIndex = useCallback((idx: number) => {
    setBehindOpen(false);
    setActiveIndex(idx);
  }, []);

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
              {String(allItems.length).padStart(2, "0")} Shipped
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {visibleItems.map((item, idx) => {
              const globalNum = String(startIdx + idx + 1).padStart(2, "0");
              const deployedUrl = getDeployedSiteUrl(item.projectUrl, item.githubUrl);
              const primaryHref =
                deployedUrl || toSafeExternalUrl(item.githubUrl) || toSafeExternalUrl(item.projectUrl);
              const githubHref = toSafeExternalUrl(item.githubUrl);

              return (
                <article
                  key={item.id}
                  className="group border border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--bg-elevated)] flex flex-col transition-colors"
                >
                  {/* Minimal Monochrome Browser Frame Header */}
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
            totalItems={allItems.length}
            itemLabel={allItems.length === 1 ? "project" : "projects"}
            onPageChange={(nextPage) => {
              hasPaginatedRef.current = true;
              setPage(nextPage);
            }}
          />
        </div>
      </section>
    );
  }

  // ── HOMEPAGE INTERACTIVE 3D FANNED SHOWCASE DECK (`#works`) ──
  const activeDeployedUrl = getDeployedSiteUrl(activeItem.projectUrl, activeItem.githubUrl);
  const activeGithubUrl = toSafeExternalUrl(activeItem.githubUrl);
  const activePrimaryUrl =
    activeDeployedUrl || activeGithubUrl || toSafeExternalUrl(activeItem.projectUrl);
  const details = buildProjectDetails(activeItem, activeDeployedUrl);

  const deckCards: Array<{
    item: PortfolioItem;
    index: number;
    role: "prev" | "front" | "next";
  }> = [];

  if (allItems.length >= 3) {
    deckCards.push({ item: allItems[prevIndex], index: prevIndex, role: "prev" });
    deckCards.push({ item: allItems[nextIndex], index: nextIndex, role: "next" });
  } else if (allItems.length === 2) {
    deckCards.push({ item: allItems[nextIndex], index: nextIndex, role: "next" });
  }
  deckCards.push({ item: activeItem, index: safeIndex, role: "front" });

  return (
    <section
      ref={sectionRef}
      id="works"
      className="py-20 sm:py-28 md:py-32 px-5 sm:px-8 md:px-14 bg-transparent text-[var(--fg)] border-b border-[var(--border)] relative z-10 overflow-x-clip"
    >
      <div className="max-w-[1280px] mx-auto">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12 sm:mb-16">
          <div>
            <p className="editorial-kicker text-[var(--muted)] mb-2">01 · Featured Builds</p>
            <ScrubHeading
              text="SELECTED WORK"
              className="text-[clamp(2rem,4.4vw,3.75rem)]"
            />
          </div>
          <p className="text-[14px] text-[var(--muted)] max-w-[360px] leading-relaxed">
            Deployed applications and full-stack software systems—browse the deck or open any live
            build directly.
          </p>
        </div>

        {/* 2-Column Interactive Studio Deck (`1.45fr 1fr`) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* LEFT: 3D Fanned Browser-Framed Deck + Glass Controls + Thumbnail Strip */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") goPrev();
                if (e.key === "ArrowRight") goNext();
              }}
              onTouchStart={(e) => {
                touchStartXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartXRef.current === null) return;
                const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
                const delta = endX - touchStartXRef.current;
                touchStartXRef.current = null;
                if (Math.abs(delta) > 45) {
                  if (delta < 0) goNext();
                  else goPrev();
                }
              }}
              aria-label="Selected projects showcase deck"
              className="relative w-full aspect-[16/11] sm:aspect-[16/10.5] flex items-center justify-center focus:outline-none"
              style={{ perspective: "1500px" }}
            >
              {deckCards.map(({ item, index, role }) => {
                const isFront = role === "front";
                const deployed = getDeployedSiteUrl(item.projectUrl, item.githubUrl);

                const transformStyle = isFront
                  ? "translate3d(0, 0, 32px) rotateY(0deg) scale(1)"
                  : role === "next"
                  ? "translate3d(10%, 10px, -60px) rotateY(-10deg) scale(0.9)"
                  : "translate3d(-10%, 10px, -60px) rotateY(10deg) scale(0.9)";

                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (!isFront) {
                        selectIndex(index);
                      } else if (activePrimaryUrl) {
                        window.open(activePrimaryUrl, "_blank", "noopener,noreferrer");
                      }
                    }}
                    style={{
                      transform: transformStyle,
                      transformStyle: "preserve-3d",
                    }}
                    className={`absolute inset-x-0 sm:inset-x-5 md:inset-x-7 top-0 bottom-0 border bg-[var(--bg-elevated)] flex flex-col overflow-hidden transition-[transform,opacity,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform cursor-pointer ${
                      isFront
                        ? "z-30 opacity-100 border-[var(--border-strong)] shadow-[0_26px_64px_rgba(0,0,0,0.35)]"
                        : role === "next"
                        ? "z-20 opacity-45 hover:opacity-70 border-[var(--border)]"
                        : "z-10 opacity-35 hover:opacity-60 border-[var(--border)]"
                    }`}
                  >
                    {/* Minimal Monochrome Browser Window Top Chrome */}
                    <div className="h-8 shrink-0 px-3.5 border-b border-[var(--border)] bg-[var(--bg)] flex items-center justify-between gap-2 select-none">
                      <div className="flex items-center gap-1.5" aria-hidden="true">
                        <span className="w-2 h-2 rounded-full border border-[var(--border-strong)]" />
                        <span className="w-2 h-2 rounded-full border border-[var(--border-strong)]" />
                        <span className="w-2 h-2 rounded-full border border-[var(--border-strong)]" />
                      </div>
                      <span className="font-mono text-[10px] tracking-[0.04em] text-[var(--muted)] truncate">
                        {deployed ? getDisplayHost(deployed) : `github.com/ZAndrie/${item.title.replace(/\s+/g, "-")}`}
                      </span>
                      <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--subtle)] shrink-0">
                        {deployed ? "LIVE" : "REPO"}
                      </span>
                    </div>

                    {/* Full-Bleed Live Website / Cover Stage */}
                    <div className="relative flex-1 bg-[var(--bg-subtle)] overflow-hidden">
                      {renderCardMedia(item)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Liquid-Glass Deck Controls + Thumbnail Switcher Strip */}
            <div className="flex flex-col items-center gap-4 pt-2">
              {allItems.length > 1 && (
                <div className="inline-flex items-center gap-2 px-2 py-1.5 rounded-full studio-glass">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous project"
                    className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] active:scale-95 transition-colors cursor-pointer"
                  >
                    <ArrowLeft size={15} />
                  </button>
                  <span className="px-3 font-mono text-[11px] tabular-nums tracking-[0.14em] text-[var(--muted)]">
                    <strong className="text-[var(--fg)] font-medium">
                      {String(safeIndex + 1).padStart(2, "0")}
                    </strong>{" "}
                    / {String(allItems.length).padStart(2, "0")}
                  </span>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next project"
                    className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] active:scale-95 transition-colors cursor-pointer"
                  >
                    <ArrowRight size={15} />
                  </button>
                </div>
              )}

              {/* Compact Thumbnail Switcher Strip */}
              {allItems.length > 1 && (
                <div className="w-full flex items-center justify-center flex-wrap gap-2">
                  {allItems.map((item, idx) => {
                    const isCurrent = idx === safeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectIndex(idx)}
                        aria-label={`Show ${item.title}`}
                        title={item.title}
                        className={`relative w-[68px] sm:w-[78px] aspect-[16/10] overflow-hidden border transition-all duration-200 cursor-pointer ${
                          isCurrent
                            ? "border-[var(--fg)] opacity-100 scale-[1.03]"
                            : "border-[var(--border)] opacity-45 hover:opacity-85"
                        }`}
                      >
                        {renderCardMedia(item, true)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Active Project Spec Panel + Expandable 'Behind the Build' Accordion */}
          <div className="lg:col-span-5 flex flex-col gap-5 lg:pt-2">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--border)] font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
              <span>
                Project {String(safeIndex + 1).padStart(2, "0")} /{" "}
                {String(allItems.length).padStart(2, "0")}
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

            <div>
              <h3 className="font-display text-[clamp(1.85rem,3vw,2.6rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-[var(--fg)]">
                {activeItem.title}
              </h3>

              <p className="text-[15px] leading-[1.68] text-[var(--muted)] mt-3.5">
                {activeItem.subtitle}
              </p>
            </div>

            {/* Monochrome Tech Tags */}
            {details.stack.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {details.stack.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 border border-[var(--border)] bg-[var(--bg-elevated)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--fg)]/85"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Primary Sharp Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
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

            {/* Expandable '+ BEHIND THE BUILD' Studio Accordion */}
            <div className="mt-2 border-t border-b border-[var(--border)]">
              <button
                type="button"
                onClick={() => setBehindOpen((v) => !v)}
                aria-expanded={behindOpen}
                className="w-full py-3.5 flex items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--fg)] hover:opacity-75 transition-opacity cursor-pointer"
              >
                <span>Behind the build</span>
                {behindOpen ? <Minus size={14} /> : <Plus size={14} />}
              </button>

              {behindOpen && (
                <dl className="pb-4 pt-1 flex flex-col gap-3.5 text-[13px] border-t border-[var(--border)]/60">
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--subtle)] mb-1">
                      Role &amp; Focus
                    </dt>
                    <dd className="text-[var(--fg)]/90 leading-relaxed">{details.role}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--subtle)] mb-1">
                      Delivery
                    </dt>
                    <dd className="text-[var(--fg)]/90 leading-relaxed">{details.delivery}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--subtle)] mb-1">
                      Overview
                    </dt>
                    <dd className="text-[var(--muted)] leading-relaxed">{activeItem.subtitle}</dd>
                  </div>
                </dl>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Centered Pill CTA ("See all projects") */}
        <div className="mt-14 flex justify-center">
          <Link
            href="/works"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-[var(--border-strong)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--fg)] transition-colors"
          >
            <span>See all projects ({allItems.length})</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </section>
  );
}
