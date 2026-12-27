"use client";

import { useState, useRef, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { GitHubAffiliateItem } from "@/lib/github";
import { toSafeExternalUrl } from "@/lib/urlSafety";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export default function Affiliates({
  initialItems = [],
}: {
  initialItems?: GitHubAffiliateItem[];
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [showAll, setShowAll] = useState(false);

  const visibleItems = showAll ? initialItems : initialItems.slice(0, 4);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(id);
  }, [showAll]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-aff-rule",
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.95,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 90%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-aff-head",
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 90%",
              once: true,
            },
          }
        );

        gsap.utils.toArray<HTMLElement>(".gsap-row-reveal").forEach((row) => {
          gsap.fromTo(
            row,
            { opacity: 0, y: 34 },
            {
              opacity: 1,
              y: 0,
              duration: 0.8,
              ease: "power3.out",
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: row,
                start: "top 92%",
                once: true,
              },
            }
          );
        });
      });

      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".gsap-num-even").forEach((num) => {
          gsap.fromTo(
            num,
            { x: -12 },
            {
              x: 10,
              ease: "none",
              scrollTrigger: {
                trigger: num,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            }
          );
        });
        gsap.utils.toArray<HTMLElement>(".gsap-num-odd").forEach((num) => {
          gsap.fromTo(
            num,
            { x: 12 },
            {
              x: -10,
              ease: "none",
              scrollTrigger: {
                trigger: num,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            }
          );
        });
      });
    },
    { scope: sectionRef, dependencies: [initialItems.length] }
  );

  // Smoothly reveal newly expanded affiliation rows without re-fading rows 01–04
  useGSAP(
    () => {
      if (!showAll) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const extraRows = gsap.utils.toArray<HTMLElement>(".gsap-row-reveal").slice(4);
        if (extraRows.length > 0) {
          gsap.fromTo(
            extraRows,
            { opacity: 0, y: 28 },
            {
              opacity: 1,
              y: 0,
              duration: 0.7,
              stagger: 0.08,
              ease: "power3.out",
              clearProps: "transform,opacity",
            }
          );
        }
      });
    },
    { scope: sectionRef, dependencies: [showAll] }
  );

  if (!initialItems || initialItems.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      id="affiliates"
      className="pt-24 pb-16 sm:py-24 md:py-36 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10"
    >
      <div className="max-w-[1160px] mx-auto">
        {/* Quiet Micro-Label + Animated Hairline */}
        <div className="relative pb-4 flex items-center justify-between text-[13px] text-[var(--muted)]">
          <span className="gsap-aff-head">Affiliates &amp; positions</span>
          <span className="gsap-aff-head tabular-nums">
            {String(initialItems.length).padStart(2, "0")}{" "}
            {initialItems.length === 1 ? "affiliation" : "affiliations"}
          </span>
          <div
            aria-hidden="true"
            className="gsap-aff-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
          />
        </div>

        {/* Alternating Full-Width Editorial Rows matching Works */}
        <div className="work-list divide-y divide-[var(--border)] border-b border-[var(--border)]">
          {visibleItems.map((item, idx) => {
            const num = String(idx + 1).padStart(2, "0");
            const isEven = idx % 2 === 0;
            const safeUrl = toSafeExternalUrl(item.url);

            const rowContent = (
              <div
                className={`gsap-row-reveal flex items-baseline justify-between gap-4 sm:gap-6 flex-row ${
                  isEven ? "sm:flex-row" : "sm:flex-row-reverse"
                }`}
              >
                {/* Giant Hollow Outlined Times New Roman Numeral */}
                <span
                  className={`${
                    isEven ? "gsap-num-even" : "gsap-num-odd"
                  } num-outline text-[clamp(2.25rem,8.5vw,7.4rem)] leading-[0.88] tracking-[-0.03em] shrink-0 select-none will-change-transform`}
                >
                  {num}
                </span>

                {/* Giant Solid Times New Roman Position Title & Organization Details */}
                <div
                  className={`min-w-0 flex-1 text-right ${
                    isEven ? "sm:text-right" : "sm:text-left"
                  }`}
                >
                  <h3 className="font-display text-[clamp(1.65rem,5.4vw,4.5rem)] leading-[1.04] sm:leading-[0.98] tracking-[-0.03em] text-[var(--fg)] break-words group-hover:italic transition-all">
                    {item.position || item.organization}
                  </h3>

                  <p className="text-[13px] sm:text-[14px] text-[var(--muted)] mt-2.5 text-pretty">
                    {item.organization && (
                      <span className="text-[var(--fg)]/80 font-medium">{item.organization}</span>
                    )}
                    {item.organization && item.period && " — "}
                    {item.period && (
                      <span className="tabular-nums whitespace-nowrap">{item.period}</span>
                    )}
                    {(item.organization || item.period) && item.status && " · "}
                    {item.status && <span>{item.status}</span>}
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
            );

            if (safeUrl) {
              return (
                <a
                  key={item.id || idx}
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gsap-affiliate-row work-row group block py-7 sm:py-12 md:py-14 transition-opacity duration-300 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--fg)]"
                >
                  {rowContent}
                </a>
              );
            }

            return (
              <article
                key={item.id || idx}
                className="gsap-affiliate-row work-row group py-7 sm:py-12 md:py-14 transition-opacity duration-300"
              >
                {rowContent}
              </article>
            );
          })}
        </div>

        {/* Centered Matte Pill CTA matching Works */}
        {initialItems.length > 4 && (
          <div className="pt-12 sm:pt-14 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              data-magnetic
              className="pill-cta min-h-[46px] cursor-pointer"
            >
              {showAll
                ? "Show fewer affiliations"
                : `All affiliations (${initialItems.length})`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
