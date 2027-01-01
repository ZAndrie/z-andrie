"use client";

import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { Plus, Minus, ExternalLink } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { GitHubAffiliateItem } from "@/lib/github";
import { toSafeExternalUrl } from "@/lib/urlSafety";
import Pagination from "@/components/ui/Pagination";
import ScrubHeading from "@/components/ui/ScrubHeading";
import { anchorSectionOnPageChange, getLenis } from "@/lib/smoothScroll";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export default function Affiliates({
  initialItems = [],
}: {
  initialItems?: GitHubAffiliateItem[];
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(initialItems[0]?.id ?? null);
  const hasPaginatedRef = useRef(false);

  const perPage = 10;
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
    }, 220);
    return () => window.clearTimeout(timer);
  }, [safePage]);

  if (!initialItems || initialItems.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      id="affiliates"
      className="py-20 sm:py-28 md:py-32 px-5 sm:px-8 md:px-14 bg-transparent text-[var(--fg)] border-b border-[var(--border)] relative z-10 overflow-x-clip"
    >
      <div className="max-w-[1280px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12 sm:mb-16">
          <div>
            <p className="editorial-kicker text-[var(--muted)] mb-2">
              05 · Leadership &amp; Memberships
            </p>
            <ScrubHeading
              text="AFFILIATES"
              className="text-[clamp(2rem,4.4vw,3.75rem)]"
            />
          </div>
          <span className="editorial-kicker text-[var(--muted)]">
            {String(initialItems.length).padStart(2, "0")}{" "}
            {initialItems.length === 1 ? "Affiliation" : "Affiliations"}
          </span>
        </div>

        {/* Unified Vertical Timeline Rail (matching Experience & Education) */}
        <div className="relative pl-7 sm:pl-10">
          <div
            aria-hidden="true"
            className="absolute left-[5px] sm:left-[7px] top-3 bottom-3 w-px bg-[var(--border-strong)]"
          />

          <div
            className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]"
            onKeyDown={(e) => {
              if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
              const triggers = Array.from(
                e.currentTarget.querySelectorAll<HTMLButtonElement>("button[aria-expanded]")
              );
              const idx = triggers.indexOf(e.target as HTMLButtonElement);
              if (idx === -1 || triggers.length === 0) return;
              e.preventDefault();
              if (e.key === "ArrowDown") triggers[(idx + 1) % triggers.length]?.focus();
              else if (e.key === "ArrowUp")
                triggers[(idx - 1 + triggers.length) % triggers.length]?.focus();
              else if (e.key === "Home") triggers[0]?.focus();
              else if (e.key === "End") triggers[triggers.length - 1]?.focus();
            }}
          >
            {visibleItems.map((item, idx) => {
              const key = item.id || `aff-${startIdx + idx}`;
              const isOpen = expandedId === key;
              const safeUrl = toSafeExternalUrl(item.url);

              return (
                <div key={key} className="relative">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-7 sm:-left-10 top-7 w-[11px] h-[11px] sm:w-[15px] sm:h-[15px] rounded-full border transition-colors duration-200 ${
                      isOpen
                        ? "bg-[var(--fg)] border-[var(--fg)]"
                        : "bg-[var(--bg)] border-[var(--border-strong)]"
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : key)}
                    aria-expanded={isOpen}
                    className="w-full py-6 text-left flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 group cursor-pointer"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-8 min-w-0 flex-1">
                      <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-[var(--muted)] tabular-nums shrink-0 sm:w-[120px]">
                        {item.period || "Active"}
                      </span>

                      <div className="min-w-0">
                        <h3 className="font-display text-[20px] sm:text-[24px] font-semibold leading-[1.16] tracking-[-0.02em] text-[var(--fg)] group-hover:opacity-75 transition-opacity">
                          {item.position || item.organization}
                        </h3>
                        <p className="text-[14px] text-[var(--muted)] mt-1">
                          {item.organization}
                          {item.location ? ` · ${item.location}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {item.status && (
                        <span className="px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--surface)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                          {item.status}
                        </span>
                      )}
                      <span className="text-[var(--muted)] group-hover:text-[var(--fg)] transition-colors">
                        {isOpen ? <Minus size={15} /> : <Plus size={15} />}
                      </span>
                    </div>
                  </button>

                  {isOpen && (item.description || safeUrl) && (
                    <div className="pb-6 sm:pl-[152px] pr-4 flex flex-col gap-3">
                      {item.description && (
                        <p className="text-[14px] leading-[1.68] text-[var(--muted)] max-w-[640px]">
                          {item.description}
                        </p>
                      )}
                      {safeUrl && (
                        <div>
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--fg)] underline underline-offset-4 hover:opacity-70 transition-opacity"
                          >
                            <span>Visit organization</span>
                            <ExternalLink size={12} />
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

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
