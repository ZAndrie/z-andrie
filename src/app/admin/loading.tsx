export default function AdminLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading workspace section"
      className="flex flex-col gap-8 pb-20 animate-pulse"
    >
      <div className="pb-6 border-b border-[var(--border)] flex flex-col gap-3">
        <div className="h-3 w-28 bg-[var(--bg-subtle)]" />
        <div className="h-10 w-64 bg-[var(--bg-elevated)]" />
        <div className="h-4 w-96 max-w-full bg-[var(--bg-elevated)]" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-44 border border-[var(--border)] bg-[var(--bg-elevated)]/60 p-6 flex flex-col justify-between"
          >
            <div className="h-3 w-12 bg-[var(--bg-subtle)]" />
            <div className="space-y-2.5">
              <div className="h-6 w-2/3 bg-[var(--bg-subtle)]" />
              <div className="h-3 w-full bg-[var(--bg-subtle)]/70" />
            </div>
            <div className="h-px w-full bg-[var(--border)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
