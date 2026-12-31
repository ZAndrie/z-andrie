"use client";

import { useMemo } from "react";

interface PaginationProps {
  currentPage: number; // 1-indexed
  totalPages: number;
  totalItems?: number;
  itemLabel?: string;
  onPageChange: (page: number) => void;
  compact?: boolean;
  className?: string;
}

function buildPageList(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

/**
 * Monochrome editorial pagination control matching the portfolio's hairline + circular
 * architectural rhythm (`Page 01 of 03` · numbered pills · ← / → controls).
 */
export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  itemLabel,
  onPageChange,
  compact = false,
  className = "",
}: PaginationProps) {
  const safePage = Math.max(1, Math.min(totalPages, currentPage));
  const pages = useMemo(() => buildPageList(safePage, totalPages), [safePage, totalPages]);

  if (totalPages <= 1) return null;

  const btnSize = compact ? "w-9 h-9 text-[12px]" : "w-11 h-11 sm:w-[46px] sm:h-[46px] text-[13px]";

  return (
    <nav
      aria-label="Pagination"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" && safePage > 1) {
          e.preventDefault();
          onPageChange(safePage - 1);
        } else if (e.key === "ArrowRight" && safePage < totalPages) {
          e.preventDefault();
          onPageChange(safePage + 1);
        } else if (e.key === "Home" && safePage !== 1) {
          e.preventDefault();
          onPageChange(1);
        } else if (e.key === "End" && safePage !== totalPages) {
          e.preventDefault();
          onPageChange(totalPages);
        }
      }}
      className={`${
        compact ? "pt-5 mt-2" : "mt-12 sm:mt-14 pt-6"
      } border-t border-[var(--border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${className}`}
    >
      <div className="editorial-kicker text-[var(--muted)] flex items-center gap-2">
        <span>
          Page {String(safePage).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
        </span>
        {typeof totalItems === "number" && itemLabel && (
          <>
            <span aria-hidden="true" className="opacity-40">
              ·
            </span>
            <span>
              {totalItems} {itemLabel}
            </span>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Previous page"
          className={`${btnSize} rounded-full border border-[var(--border-strong)] text-[var(--fg)] flex items-center justify-center hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition-[background-color,color,border-color,transform] duration-150 cursor-pointer`}
        >
          ←
        </button>

        {pages.map((entry, idx) =>
          entry === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="px-1 text-[12px] text-[var(--muted)] select-none"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-label={`Page ${entry}`}
              aria-current={entry === safePage ? "page" : undefined}
              className={`${btnSize} rounded-full border font-mono tabular-nums flex items-center justify-center active:scale-95 transition-[background-color,color,border-color,transform] duration-150 cursor-pointer ${
                entry === safePage
                  ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] border-[var(--inverse-bg)]"
                  : "border-[var(--border)] text-[var(--muted)] hover:border-[var(--fg)] hover:text-[var(--fg)]"
              }`}
            >
              {String(entry).padStart(2, "0")}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label="Next page"
          className={`${btnSize} rounded-full border border-[var(--border-strong)] text-[var(--fg)] flex items-center justify-center hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition-[background-color,color,border-color,transform] duration-150 cursor-pointer`}
        >
          →
        </button>
      </div>
    </nav>
  );
}
