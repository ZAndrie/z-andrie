"use client";

import { useRef } from "react";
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

  useGSAP(
    () => {
      gsap.fromTo(
        ".gsap-affiliate-row",
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 88%",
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

        {/* Clean Full-Width Architectural Roster */}
        <div className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
          {initialItems.map((item, idx) => {
            const num = String(idx + 1).padStart(2, "0");
            const safeUrl =
              item.url && /^https?:\/\//i.test(item.url.trim()) ? item.url.trim() : null;

            return (
              <article
                key={item.id || idx}
                className="gsap-affiliate-row group py-8 sm:py-10 md:py-11 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-baseline"
              >
                {/* Index & Period */}
                <div className="md:col-span-2 flex md:flex-col items-baseline justify-between md:justify-start gap-2 text-[12px] text-[var(--muted)] tabular-nums">
                  <span>{num}</span>
                  {item.period && (
                    <span className="text-[13px] text-[var(--fg)]/75">{item.period}</span>
                  )}
                </div>

                {/* Role & Organization */}
                <div className="md:col-span-5">
                  <h3 className="font-display text-[26px] sm:text-[34px] leading-[1.08] tracking-[-0.025em] text-[var(--fg)] break-words group-hover:italic transition-all">
                    {item.position || item.organization}
                  </h3>

                  {item.organization && (
                    <p className="text-[15px] font-medium text-[var(--fg)]/85 mt-2">
                      {item.organization}
                    </p>
                  )}

                  {(item.location || item.status) && (
                    <p className="text-[12px] text-[var(--muted)] mt-1 flex flex-wrap items-center gap-x-2">
                      {item.status && <span>{item.status}</span>}
                      {item.status && item.location && (
                        <span aria-hidden="true" className="opacity-45">
                          ·
                        </span>
                      )}
                      {item.location && <span>{item.location}</span>}
                    </p>
                  )}
                </div>

                {/* Scope / Responsibilities & Optional External Link */}
                <div className="md:col-span-5 md:pt-1">
                  {item.description && (
                    <p className="text-[14px] sm:text-[15px] leading-[1.72] text-[var(--muted)]">
                      {item.description}
                    </p>
                  )}

                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[44px] inline-flex items-center gap-1 mt-1 text-[13px] text-[var(--fg)]/80 hover:text-[var(--fg)] underline underline-offset-4 transition-colors"
                    >
                      <span>Visit organization</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
