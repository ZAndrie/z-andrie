export default function RootLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading page"
      className="min-h-[70vh] w-full flex flex-col items-center justify-center px-6 py-24 bg-transparent text-[var(--fg)]"
    >
      <div className="w-full max-w-[1160px] mx-auto flex flex-col gap-6 animate-pulse">
        <div className="h-3 w-40 bg-[var(--border)]" />
        <div className="h-px w-full bg-[var(--border)]" />
        <div className="h-12 w-2/3 max-w-lg bg-[var(--bg-elevated)] mt-2" />
        <div className="h-4 w-1/2 max-w-md bg-[var(--bg-elevated)]" />
      </div>
    </div>
  );
}
