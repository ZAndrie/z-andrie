"use client";

import { usePathname } from "next/navigation";

/**
 * Clean monochrome studio canvas backdrop matching the stark dark (#0a0a0a) /
 * warm paper (#f4f3ef) architectural minimalism — ultra-lightweight pure CSS
 * vignette with zero heavy image decoding overhead.
 */
export default function SiteBackdrop() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  return (
    <div
      aria-hidden="true"
      className="site-backdrop print:hidden fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-[var(--bg)]"
    >
      {/* Subtle architectural radial glow at top-center for calm studio depth */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(ellipse 75% 48% at 50% 0%, var(--grid-line) 0%, transparent 72%)",
        }}
      />
    </div>
  );
}
