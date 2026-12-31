"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowUp, Keyboard } from "lucide-react";
import { jumpToSection } from "@/lib/smoothScroll";
import { OPEN_SHORTCUTS_EVENT } from "@/components/layout/KeyboardNavigation";

const FOOTER_LINKS = [
  { name: "Work", href: "/works" },
  { name: "Credentials", href: "/certificates" },
  { name: "Devlogs", href: "/blog" },
  { name: "Resume", href: "/resume" },
];

export default function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin") || pathname.startsWith("/login")) {
    return null;
  }

  const handleBackToTop = () => {
    if (pathname === "/") {
      jumpToSection("home", 0.5);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <footer className="print:hidden relative z-10 border-t border-[var(--border)] bg-[var(--footer-bg)] text-[var(--footer-fg)] px-5 sm:px-8 md:px-14 pt-8 pb-28 md:pb-10">
      <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px] text-[var(--footer-muted)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span suppressHydrationWarning className="text-[var(--footer-fg)] font-medium">
            &copy; {new Date().getFullYear()} Z Andrie Barraba
          </span>
          <span aria-hidden="true" className="opacity-35 hidden sm:inline">
            ·
          </span>
          <span>Digos City, PH</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] uppercase tracking-[0.12em]">
          {FOOTER_LINKS.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="hover:text-[var(--footer-fg)] transition-colors"
            >
              {item.name}
            </Link>
          ))}

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent(OPEN_SHORTCUTS_EVENT))}
            title="View keyboard shortcuts (?)"
            className="hidden sm:inline-flex items-center gap-1.5 hover:text-[var(--footer-fg)] transition-colors cursor-pointer"
          >
            <Keyboard size={12} />
            <span>Keys</span>
          </button>

          <Link
            href="/admin"
            prefetch={false}
            className="hover:text-[var(--footer-fg)] underline underline-offset-4 transition-colors"
          >
            Admin
          </Link>

          <button
            type="button"
            onClick={handleBackToTop}
            className="inline-flex items-center gap-1 text-[var(--footer-fg)] hover:opacity-70 transition-opacity cursor-pointer"
          >
            <span>Top</span>
            <ArrowUp size={12} />
          </button>
        </div>
      </div>
    </footer>
  );
}
