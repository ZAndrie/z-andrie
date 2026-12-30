import type { CSSProperties } from "react";

const delay = (ms: number): CSSProperties =>
  ({ "--skeleton-delay": `${ms}ms` }) as CSSProperties;

export default function AdminLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading workspace section"
      className="flex flex-col gap-8 pb-20 relative"
    >
      {/* Animated hairline progress sweep */}
      <div className="pb-6 relative flex flex-col gap-3">
        <div className="editorial-skeleton h-3 w-28" style={delay(0)} />
        <div className="editorial-skeleton h-10 w-64 max-w-full" style={delay(70)} />
        <div className="editorial-skeleton h-4 w-96 max-w-full mt-1" style={delay(130)} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] editorial-loading-bar"
        />
      </div>

      {/* Toolbar Skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="editorial-skeleton h-9 w-20 rounded-full" style={delay(140)} />
          <div className="editorial-skeleton h-9 w-24 rounded-full" style={delay(180)} />
          <div className="editorial-skeleton h-9 w-20 rounded-full" style={delay(220)} />
        </div>
        <div className="editorial-skeleton h-9 w-56 rounded-full" style={delay(240)} />
      </div>

      {/* Editorial Cards / Table Rows Shimmer */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-44 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="editorial-skeleton h-3 w-10" style={delay(160 + i * 70)} />
              <div className="editorial-skeleton h-4 w-4 rounded-full" style={delay(190 + i * 70)} />
            </div>
            <div className="space-y-2.5">
              <div className="editorial-skeleton h-6 w-2/3" style={delay(220 + i * 70)} />
              <div className="editorial-skeleton h-3 w-full" style={delay(260 + i * 70)} />
              <div className="editorial-skeleton h-3 w-4/5" style={delay(290 + i * 70)} />
            </div>
            <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between">
              <div className="editorial-skeleton h-5 w-14" style={delay(320 + i * 70)} />
              <div className="editorial-skeleton h-3 w-20" style={delay(350 + i * 70)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
