"use client";

import { useEffect } from "react";

const CHUNK_RELOAD_KEY = "za:chunk-reload-ts";

function isStaleChunkError(error: Error): boolean {
  const msg = `${error?.name || ""} ${error?.message || ""}`;
  return /ChunkLoadError|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported module|Importing a module script failed/i.test(
    msg
  );
}

export default function AppErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary caught:", error);

    // Auto-recover once if a deployment swap invalidated a cached JS chunk
    if (isStaleChunkError(error)) {
      try {
        const lastAttempt = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || "0");
        if (Date.now() - lastAttempt > 15_000) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          window.location.reload();
        }
      } catch {
        // Ignore storage restrictions
      }
    }
  }, [error]);

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-6 py-24 bg-[var(--bg)] text-[var(--fg)]">
      <div className="max-w-md w-full rounded-[22px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--card-shadow)] p-8 sm:p-10 text-center flex flex-col items-center gap-4">
        <p className="editorial-kicker text-[var(--muted)]">Notice</p>
        <h1 className="font-display text-[32px] leading-[1.08] tracking-[-0.02em] text-[var(--fg)]">
          Something interrupted <span className="italic">this view.</span>
        </h1>
        <p className="text-[14px] text-[var(--muted)] leading-relaxed">
          A temporary refresh hiccup occurred. Try again or reload to pull the latest version.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[13px] hover:opacity-85 transition-opacity cursor-pointer"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-full border border-[var(--border-strong)] text-[13px] text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] transition-colors cursor-pointer"
          >
            Reload page
          </button>
        </div>
      </div>
    </div>
  );
}
