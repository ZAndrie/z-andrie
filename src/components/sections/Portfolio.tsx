"use client";

import { useState, useRef, useEffect, useLayoutEffect } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { toSafeExternalUrl } from "@/lib/urlSafety";
import Pagination from "@/components/ui/Pagination";
import { anchorSectionOnPageChange, getLenis } from "@/lib/smoothScroll";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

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

export default function Portfolio({
  projects = [],
  showAllByDefault = false,
}: {
  projects?: PortfolioItem[];
  showAllByDefault?: boolean;
}) {
  const allItems: PortfolioItem[] =
    projects && projects.length > 0 ? projects : DEFAULT_FALLBACK_PROJECTS;

  const perPage = showAllByDefault ? 6 : 4;
  const totalPages = Math.max(1, Math.ceil(allItems.length / perPage));
  const [page, setPage] = useState(1);
  const [hoveredItem, setHoveredItem] = useState<PortfolioItem | null>(null);
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});

  const sectionRef = useRef<HTMLElement>(null);
  const followerRef = useRef<HTMLDivElement>(null);
  const xToRef = useRef<gsap.QuickToFunc | null>(null);
  const yToRef = useRef<gsap.QuickToFunc | null>(null);
  const hasPaginatedRef = useRef(false);

  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * perPage;
  const visibleItems = allItems.slice(startIdx, startIdx + perPage);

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

  // Anchor cleanly to the Works section before paint so shorter pages never jump into the next section
  useIsomorphicLayoutEffect(() => {
    if (!hasPaginatedRef.current) return;
    anchorSectionOnPageChange(sectionRef.current, "works");
  }, [safePage]);

  // Defer ScrollTrigger refresh only after an actual page switch so clicks paint immediately
  useEffect(() => {
    if (!hasPaginatedRef.current) return;
    const timer = window.setTimeout(() => {
      getLenis()?.resize();
      ScrollTrigger.refresh();
    }, 240);
    return () => window.clearTimeout(timer);
  }, [safePage]);

  // Sculptural curtain reveals + damped opposing numeral/title scroll parallax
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

      // Desktop-only 1:1 scroll-locked opposing horizontal parallax (zero lag)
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
    { scope: sectionRef, dependencies: [allItems.length] }
  );

  // Smoothly animate paginated rows and re-bind opposing desktop parallax on page switches
  useGSAP(
    () => {
      if (!hasPaginatedRef.current) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".gsap-work-row").forEach((row, i) => {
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
        gsap.utils.toArray<HTMLElement>(".gsap-work-row").forEach((row, idx) => {
          const isEven = (startIdx + idx) % 2 === 0;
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
    { scope: sectionRef, dependencies: [safePage] }
  );

  const handlePageChange = (nextPage: number) => {
    hasPaginatedRef.current = true;
    setHoveredItem(null);
    setPage(nextPage);
  };

  const activePreview = hoveredItem;
  const activeHasImage = Boolean(activePreview?.imageUrl) && !imgErrorMap[activePreview?.id || ""];
  const isGitHubOg = Boolean(activePreview?.imageUrl?.includes("opengraph.githubassets.com"));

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
          <span className="px-5 py-2 rounded-full bg-white/75 backdrop-blur-md text-[#111111] text-[12px] tracking-[-0.01em] shadow-sm">
            View project
          </span>
        </div>
      </div>

      <div className="max-w-[1160px] mx-auto">
        {/* Editorial Chapter Folio Header */}
        <div className="relative pb-3.5 flex items-baseline justify-between gap-4 text-[var(--muted)]">
          <span className="gsap-section-head editorial-kicker">02 · Selected Works</span>
          <span className="gsap-section-head editorial-kicker">
            {String(allItems.length).padStart(2, "0")} builds
          </span>
          <div
            aria-hidden="true"
            className="gsap-section-rule pointer-events-none absolute bottom-0 inset-x-0 editorial-rule-double origin-left"
          />
        </div>

        {/* Alternating Full-Width Editorial Rows */}
        <div className="work-list">
          {visibleItems.map((item, idx) => {
            const globalIdx = startIdx + idx;
            const num = String(globalIdx + 1).padStart(2, "0");
            const isEven = globalIdx % 2 === 0;
            const safeExternal =
              toSafeExternalUrl(item.projectUrl) || toSafeExternalUrl(item.githubUrl);
            const href = safeExternal || "#works";

            return (
              <a
                key={item.id}
                href={href}
                target={safeExternal ? "_blank" : undefined}
                rel={safeExternal ? "noopener noreferrer" : undefined}
                onMouseEnter={() => setHoveredItem(item)}
                onMouseLeave={() => setHoveredItem((curr) => (curr?.id === item.id ? null : curr))}
                className="gsap-work-row work-row group relative block py-7 sm:py-12 md:py-14 transition-opacity duration-300 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--fg)]"
              >
                <div
                  className={`gsap-row-inner flex items-baseline justify-between gap-4 sm:gap-6 flex-row ${
                    isEven ? "sm:flex-row" : "sm:flex-row-reverse"
                  }`}
                >
                  {/* Giant Hollow Outlined Optical Serif Numeral */}
                  <span className="gsap-num-track shrink-0 select-none will-change-transform">
                    <span className="gsap-num-reveal num-outline block text-[clamp(2.25rem,8.5vw,7.4rem)] leading-[0.88] tracking-[-0.03em]">
                      {num}
                    </span>
                  </span>

                  {/* Giant Solid Optical Serif Project Title */}
                  <div
                    className={`gsap-title-track min-w-0 flex-1 text-right will-change-transform ${
                      isEven ? "sm:text-right" : "sm:text-left"
                    }`}
                  >
                    <h3 className="gsap-row-title font-display text-[clamp(1.65rem,6.5vw,5.4rem)] leading-[1.04] sm:leading-[0.98] tracking-[-0.03em] text-[var(--fg)] break-words sm:truncate group-hover:italic transition-all">
                      {item.title}
                    </h3>
                    <p className="gsap-row-meta text-[13px] text-[var(--muted)] mt-2.5 line-clamp-2 sm:line-clamp-1">
                      <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--subtle)]">
                        {item.category || item.language || "Web Development"}
                      </span>
                      {item.subtitle ? ` — ${item.subtitle}` : ""}
                    </p>
                  </div>
                </div>

                {/* Drawing Row Hairline */}
                <div
                  aria-hidden="true"
                  className="gsap-row-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
                />
              </a>
            );
          })}
        </div>

        {/* Editorial Monochrome Pagination */}
        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={allItems.length}
          itemLabel={allItems.length === 1 ? "build" : "builds"}
          onPageChange={handlePageChange}
        />
      </div>
    </section>
  );
}
