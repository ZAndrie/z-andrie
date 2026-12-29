import type { CSSProperties } from "react";

const delay = (ms: number): CSSProperties =>
  ({ "--skeleton-delay": `${ms}ms` }) as CSSProperties;

export default function RootLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading page"
      className="min-h-[82vh] w-full pt-28 pb-24 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative"
    >
      {/* Slim animated top loading rule */}
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 h-[2px] z-[1150] editorial-loading-bar pointer-events-none"
      />

      <div className="max-w-[1160px] mx-auto flex flex-col">
        {/* Folio Kicker & Double Rule */}
        <div className="relative pb-4 mb-12 flex items-center justify-between gap-4">
          <div className="editorial-skeleton h-3 w-32" style={delay(0)} />
          <div className="editorial-skeleton h-3 w-20" style={delay(60)} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 inset-x-0 editorial-rule-double"
          />
        </div>

        {/* Display Headline & Lead Deck */}
        <div className="max-w-[760px] flex flex-col gap-4 mb-14">
          <div className="editorial-skeleton h-12 sm:h-16 w-4/5" style={delay(80)} />
          <div className="editorial-skeleton h-12 sm:h-16 w-3/5" style={delay(140)} />
          <div className="editorial-skeleton h-4 w-full max-w-[560px] mt-3" style={delay(200)} />
          <div className="editorial-skeleton h-4 w-2/3 max-w-[420px]" style={delay(240)} />
        </div>

        {/* Staggered Editorial Content Rows */}
        <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
          {[0, 1, 2].map((row) => (
            <div
              key={row}
              className="py-8 sm:py-10 flex items-baseline justify-between gap-6"
            >
              <div
                className="editorial-skeleton h-10 w-16 shrink-0"
                style={delay(260 + row * 90)}
              />
              <div className="flex-1 flex flex-col items-end gap-3">
                <div
                  className="editorial-skeleton h-8 sm:h-10 w-3/5 max-w-[420px]"
                  style={delay(300 + row * 90)}
                />
                <div
                  className="editorial-skeleton h-3.5 w-2/5 max-w-[280px]"
                  style={delay(340 + row * 90)}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
