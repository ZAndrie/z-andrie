"use client";

import { useState, useRef, useEffect, useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { GitHubAffiliateItem } from "@/lib/github";
import { toSafeExternalUrl } from "@/lib/urlSafety";
import Pagination from "@/components/ui/Pagination";
import { anchorSectionOnPageChange, getLenis } from "@/lib/smoothScroll";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export default function Affiliates({
  initialItems = [],
}: {
  initialItems?: GitHubAffiliateItem[];
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [page, setPage] = useState(1);
  const hasPaginatedRef = useRef(false);

  const perPage = 4;
  const totalPages = Math.max(1, Math.ceil(initialItems.length / perPage));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * perPage;
  const visibleItems = initialItems.slice(startIdx, startIdx + perPage);

  useIsomorphicLayoutEffect(() => {
    if (!hasPaginatedRef.current) return;
    anchorSectionOnPageChange(sectionRef.current, "affiliates");
  }, [safePage]);

  useEffect(() => {
    if (!hasPaginatedRef.current) return;
    const timer = window.setTimeout(() => {
      getLenis()?.resize();
      ScrollTrigger.refresh();
    }, 240);
    return () => window.clearTimeout(timer);
  }, [safePage]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-aff-rule",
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
          ".gsap-aff-head",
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

        gsap.utils.toArray<HTMLElement>(".gsap-affiliate-row").forEach((row) => {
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

      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".gsap-affiliate-row").forEach((row, idx) => {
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
    { scope: sectionRef, dependencies: [initialItems.length] }
  );

  // Smoothly reveal paginated affiliation rows and re-bind opposing parallax
  useGSAP(
    () => {
      if (!hasPaginatedRef.current) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".gsap-affiliate-row").forEach((row, i) => {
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
        gsap.utils.toArray<HTMLElement>(".gsap-affiliate-row").forEach((row, idx) => {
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

  if (!initialItems || initialItems.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      id="affiliates"
      className="pt-24 pb-16 sm:py-24 md:py-36 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10 overflow-x-clip"
    >
      <div className="max-w-[1160px] mx-auto">
        {/* Editorial Chapter Folio Header */}
        <div className="relative pb-3.5 flex items-baseline justify-between gap-4 text-[var(--muted)]">
          <span className="gsap-aff-head editorial-kicker">05 · Affiliates &amp; Positions</span>
          <span className="gsap-aff-head editorial-kicker">
            {String(initialItems.length).padStart(2, "0")}{" "}
            {initialItems.length === 1 ? "affiliation" : "affiliations"}
          </span>
          <div
            aria-hidden="true"
            className="gsap-aff-rule pointer-events-none absolute bottom-0 inset-x-0 editorial-rule-double origin-left"
          />
        </div>

        {/* Alternating Full-Width Editorial Rows matching Works */}
        <div className="work-list">
          {visibleItems.map((item, idx) => {
            const globalIdx = startIdx + idx;
            const num = String(globalIdx + 1).padStart(2, "0");
            const isEven = globalIdx % 2 === 0;
            const safeUrl = toSafeExternalUrl(item.url);

            const rowContent = (
              <>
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

                  {/* Giant Solid Times New Roman Position Title & Organization Details */}
                  <div
                    className={`gsap-title-track min-w-0 flex-1 text-right will-change-transform ${
                      isEven ? "sm:text-right" : "sm:text-left"
                    }`}
                  >
                    <h3 className="gsap-row-title font-display text-[clamp(1.65rem,5.4vw,4.5rem)] leading-[1.04] sm:leading-[0.98] tracking-[-0.03em] text-[var(--fg)] break-words group-hover:italic transition-all">
                      {item.position || item.organization}
                    </h3>

                    <div className="gsap-row-meta">
                      <p className="text-[13px] sm:text-[14px] text-[var(--muted)] mt-2.5 text-pretty">
                        {item.organization && (
                          <span className="text-[var(--fg)]/85 font-medium">
                            {item.organization}
                          </span>
                        )}
                        {item.organization && item.period && " — "}
                        {item.period && (
                          <span className="font-mono text-[11px] uppercase tracking-[0.1em] tabular-nums whitespace-nowrap">
                            {item.period}
                          </span>
                        )}
                        {(item.organization || item.period) && item.status && " · "}
                        {item.status && (
                          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--subtle)]">
                            {item.status}
                          </span>
                        )}
                        {item.location && ` · ${item.location}`}
                      </p>

                      {item.description && (
                        <p
                          className={`text-[13px] leading-[1.65] text-[var(--muted)]/90 mt-2 max-w-[620px] line-clamp-2 ${
                            isEven ? "ml-auto" : "ml-auto sm:ml-0"
                          }`}
                        >
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Drawing Row Hairline */}
                <div
                  aria-hidden="true"
                  className="gsap-row-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
                />
              </>
            );

            if (safeUrl) {
              return (
                <a
                  key={item.id || idx}
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gsap-affiliate-row work-row group relative block py-7 sm:py-12 md:py-14 transition-opacity duration-300 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--fg)]"
                >
                  {rowContent}
                </a>
              );
            }

            return (
              <article
                key={item.id || idx}
                className="gsap-affiliate-row work-row group relative py-7 sm:py-12 md:py-14 transition-opacity duration-300"
              >
                {rowContent}
              </article>
            );
          })}
        </div>

        {/* Editorial Monochrome Pagination */}
        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={initialItems.length}
          itemLabel={initialItems.length === 1 ? "affiliation" : "affiliations"}
          onPageChange={(nextPage) => {
            hasPaginatedRef.current = true;
            setPage(nextPage);
          }}
        />
      </div>
    </section>
  );
}
