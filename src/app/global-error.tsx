"use client";

import { useEffect } from "react";

const CHUNK_RELOAD_KEY = "za:global-chunk-reload-ts";

function isStaleChunkError(error: Error): boolean {
  const msg = `${error?.name || ""} ${error?.message || ""}`;
  return /ChunkLoadError|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported module|Importing a module script failed/i.test(
    msg
  );
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error boundary caught:", error);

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
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#f6f5f2",
          color: "#141413",
          fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            border: "1px solid rgba(20, 20, 19, 0.22)",
            padding: "36px 32px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              fontSize: "11px",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#716f69",
              margin: "0 0 12px 0",
            }}
          >
            z. andrie.
          </p>
          <h1
            style={{
              fontFamily: '"Times New Roman", Times, Georgia, serif',
              fontWeight: 400,
              fontSize: "30px",
              lineHeight: 1.1,
              margin: "0 0 12px 0",
            }}
          >
            Refreshing the latest version
          </h1>
          <p
            style={{
              fontSize: "14px",
              lineHeight: 1.6,
              color: "#4c4b47",
              margin: "0 0 24px 0",
            }}
          >
            The site was just updated or encountered a brief load interruption. Reload to continue.
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: "10px 22px",
                borderRadius: "9999px",
                border: "1px solid #141413",
                backgroundColor: "#141413",
                color: "#f6f5f2",
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              Reload
            </button>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                padding: "10px 22px",
                borderRadius: "9999px",
                border: "1px solid rgba(20, 20, 19, 0.35)",
                backgroundColor: "transparent",
                color: "#141413",
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
