"use client";

import { useState, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { GitHubAffiliateItem } from "@/lib/github";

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

  useGSAP(
    () => {
      gsap.fromTo(
        ".gsap-affiliate-row",
        { y: 18 },
        {
          y: 0,
          duration: 0.65,
          stagger: 0.06,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 92%",
            once: true,
          },
        }
      );
    },
    { scope: sectionRef, dependencies: [initialItems.length] }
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
        {/* Quiet Micro-Label + Hairline */}
        <div className="pb-4 border-b border-[var(--border)] flex items-center justify-between text-[13px] text-[var(--muted)]">
          <span>Affiliates &amp; positions</span>
          <span className="tabular-nums">
            {String(initialItems.length).padStart(2, "0")}{" "}
            {initialItems.length === 1 ? "affiliation" : "affiliations"}
          </span>
        </div>

        {/* Alternating Full-Width Editorial Rows matching Works */}
        <div className="work-list divide-y divide-[var(--border)] border-b border-[var(--border)]">
          {visibleItems.map((item, idx) => {
            const num = String(idx + 1).padStart(2, "0");
            const isEven = idx % 2 === 0;
            const safeUrl =
              item.url && /^https?:\/\//i.test(item.url.trim()) ? item.url.trim() : null;

            const rowContent = (
              <div
                className={`flex items-baseline justify-between gap-4 sm:gap-6 flex-row ${
                  isEven ? "sm:flex-row" : "sm:flex-row-reverse"
                }`}
              >
                {/* Giant Hollow Outlined Times New Roman Numeral */}
                <span className="num-outline text-[clamp(2.25rem,8.5vw,7.4rem)] leading-[0.88] tracking-[-0.03em] shrink-0 select-none">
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
                  rel="noreferrer"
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
