"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Sun, Moon, Menu, X, FileText } from "lucide-react";
import { jumpToSection } from "@/lib/smoothScroll";
import {
  applyThemeWithTransition,
  getStoredTheme,
  THEME_CHANGE_EVENT,
  type ThemeMode,
} from "@/lib/theme";

const DESKTOP_LINKS = [
  { id: "works", name: "Work", href: "/#works" },
  { id: "about", name: "About", href: "/#about" },
  { id: "skills", name: "Services", href: "/#skills" },
  { id: "certificates", name: "Credentials", href: "/#certificates" },
  { id: "stack", name: "Stack", href: "/#stack" },
  { id: "blog", name: "Devlogs", href: "/#blog" },
  { id: "contact", name: "Contact", href: "/#contact" },
];

const MOBILE_ALL_LINKS = [
  { id: "home", name: "Home", href: "/" },
  { id: "works", name: "Work", href: "/#works" },
  { id: "about", name: "About", href: "/#about" },
  { id: "skills", name: "Services", href: "/#skills" },
  { id: "expertise", name: "Experience", href: "/#expertise" },
  { id: "affiliates", name: "Affiliates", href: "/#affiliates" },
  { id: "certificates", name: "Credentials", href: "/#certificates" },
  { id: "stack", name: "Stack", href: "/#stack" },
  { id: "blog", name: "Devlogs", href: "/#blog" },
  { id: "contact", name: "Contact", href: "/#contact" },
];

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [activeId, setActiveId] = useState<string>("home");
  const pathname = usePathname();
  const router = useRouter();

  const isDisabled = pathname.startsWith("/admin") || pathname.startsWith("/login");

  // Sync theme with storage and global events
  useEffect(() => {
    setTheme(getStoredTheme());
    const onTheme = (e: Event) => {
      const next = (e as CustomEvent<ThemeMode>).detail;
      if (next === "light" || next === "dark") setTheme(next);
    };
    window.addEventListener(THEME_CHANGE_EVENT, onTheme);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, onTheme);
  }, []);

  // Active section tracker for persistent floating pill capsule
  useEffect(() => {
    if (isDisabled || pathname !== "/") return;

    let rafId: number | null = null;

    const handleScrollFrame = () => {
      rafId = null;
      const y = window.scrollY;
      const refLine = y + Math.min(window.innerHeight * 0.36, 320);
      let current = "home";
      for (const item of DESKTOP_LINKS) {
        const el = document.getElementById(item.id);
        if (el) {
          const top = el.getBoundingClientRect().top + y;
          if (top <= refLine) current = item.id;
        }
      }
      setActiveId(current);
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(handleScrollFrame);
      }
    };

    handleScrollFrame();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [isDisabled, pathname]);

  // Close mobile menu on Escape or route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

  const toggleTheme = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const next: ThemeMode = theme === "dark" ? "light" : "dark";
      setTheme(next);
      applyThemeWithTransition(next, e);
    },
    [theme]
  );

  const handleNavClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, link: { id: string; href: string }) => {
      e.preventDefault();
      setMobileMenuOpen(false);

      if (pathname === "/" || pathname === "") {
        jumpToSection(link.id, 0.45);
      } else {
        router.push(link.href);
      }
    },
    [pathname, router]
  );

  if (isDisabled) return null;

  const isResumePage = pathname === "/resume";

  return (
    <>
      {/* Minimal Top Bar Wordmark + Resume Link (scrolls naturally with page) */}
      <header className="print:hidden absolute top-0 left-0 right-0 z-[900] pointer-events-none select-none">
        <div className="w-full max-w-[1360px] mx-auto px-5 sm:px-8 md:px-14 pt-5 md:pt-6 flex items-center justify-between">
          <Link
            href="/"
            onClick={(e) => handleNavClick(e, { id: "home", href: "/" })}
            className="pointer-events-auto min-h-[40px] inline-flex items-center font-display text-[17px] sm:text-[18px] font-semibold tracking-[-0.02em] text-[var(--fg)] hover:opacity-65 transition-opacity"
          >
            z. andrie.
          </Link>

          <Link
            href={isResumePage ? "/" : "/resume"}
            prefetch
            className="pointer-events-auto min-h-[38px] px-4 rounded-full inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--fg)] border border-[var(--border-strong)] bg-[var(--surface)]/80 backdrop-blur-sm hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] transition-colors"
          >
            <span>{isResumePage ? "← Portfolio" : "CV / Resume"}</span>
            {!isResumePage && <span aria-hidden="true">↗</span>}
          </Link>
        </div>
      </header>

      {/* Desktop Centered Floating Liquid-Glass Pill Navbar (Always Visible) */}
      <nav
        aria-label="Primary Navigation"
        onKeyDown={(e) => {
          if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
          const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("a, button"));
          const idx = items.indexOf(e.target as HTMLElement);
          if (idx === -1 || items.length === 0) return;
          e.preventDefault();
          if (e.key === "ArrowRight") items[(idx + 1) % items.length]?.focus();
          else if (e.key === "ArrowLeft")
            items[(idx - 1 + items.length) % items.length]?.focus();
          else if (e.key === "Home") items[0]?.focus();
          else if (e.key === "End") items[items.length - 1]?.focus();
        }}
        className="print:hidden hidden md:flex fixed top-5 left-1/2 -translate-x-1/2 z-[1050] items-center gap-0.5 px-2 py-1.5 rounded-full studio-glass shadow-[0_14px_38px_rgba(0,0,0,0.22)] select-none"
      >
        {DESKTOP_LINKS.map((link) => {
          const isActive =
            (pathname === "/" && activeId === link.id) ||
            (link.id === "works" && pathname.startsWith("/works")) ||
            (link.id === "blog" && pathname.startsWith("/blog")) ||
            (link.id === "certificates" && pathname.startsWith("/certificates"));

          return (
            <Link
              key={link.id}
              href={link.href}
              onClick={(e) => handleNavClick(e, link)}
              className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium tracking-[-0.01em] transition-[background-color,color] duration-200 ${
                isActive
                  ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)]"
                  : "text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--fg)]/[0.06]"
              }`}
            >
              {link.name}
            </Link>
          );
        })}

        <span aria-hidden="true" className="w-px h-4 bg-[var(--border-strong)] mx-1.5" />

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--fg)]/[0.08] active:scale-95 transition-[background-color,color,transform] duration-150 cursor-pointer"
        >
          {theme === "dark" ? <Sun size={14} strokeWidth={1.8} /> : <Moon size={14} strokeWidth={1.8} />}
        </button>
      </nav>

      {/* Desktop Fixed Left Vertical Social Rail */}
      <aside
        aria-label="Social Links"
        className="print:hidden hidden xl:flex fixed left-6 top-1/2 -translate-y-1/2 z-[900] flex-col items-center gap-4 text-[var(--muted)] select-none"
      >
        <a
          href="https://github.com/ZAndrie"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub"
          title="GitHub"
          className="p-1.5 hover:text-[var(--fg)] hover:-translate-y-0.5 transition-all duration-200"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
          </svg>
        </a>

        <a
          href="https://www.linkedin.com/in/z-andrie-barraba-474428401/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="LinkedIn"
          title="LinkedIn"
          className="p-1.5 hover:text-[var(--fg)] hover:-translate-y-0.5 transition-all duration-200"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
          </svg>
        </a>

        <a
          href="https://www.instagram.com/4ndr_eiiz/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
          title="Instagram"
          className="p-1.5 hover:text-[var(--fg)] hover:-translate-y-0.5 transition-all duration-200"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
          </svg>
        </a>

        <Link
          href="/resume"
          aria-label="View Resume"
          title="View Resume"
          className="p-1.5 hover:text-[var(--fg)] hover:-translate-y-0.5 transition-all duration-200"
        >
          <FileText size={16} strokeWidth={1.8} />
        </Link>

        <span aria-hidden="true" className="w-px h-10 bg-[var(--border-strong)] mt-1" />
      </aside>

      {/* Mobile Bottom Sheet Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => setMobileMenuOpen(false)}
        className={`print:hidden md:hidden fixed inset-0 z-[1040] bg-black/55 transition-opacity duration-200 ${
          mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Mobile Expandable Drawer above Thumb Pill */}
      <div
        aria-hidden={!mobileMenuOpen}
        inert={!mobileMenuOpen ? true : undefined}
        className={`print:hidden md:hidden fixed bottom-[76px] left-4 right-4 z-[1045] max-h-[70dvh] overflow-y-auto rounded-2xl bg-[var(--bg)]/96 backdrop-blur-xl border border-[var(--border-strong)] shadow-[0_24px_60px_rgba(0,0,0,0.5)] p-5 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          mobileMenuOpen
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-4 pointer-events-none"
        }`}
      >
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border)] font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
          <span>Navigation</span>
          <span>Digos City, PH</span>
        </div>

        <ul className="grid grid-cols-2 gap-2">
          {MOBILE_ALL_LINKS.map((link, idx) => (
            <li key={link.id}>
              <Link
                href={link.href}
                onClick={(e) => handleNavClick(e, link)}
                className="min-h-[42px] px-3 rounded-xl flex items-center justify-between gap-2 text-[13px] font-medium text-[var(--fg)] bg-[var(--surface)] border border-[var(--border)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] transition-colors"
              >
                <span className="truncate">{link.name}</span>
                <span className="font-mono text-[10px] opacity-50 shrink-0 tabular-nums">
                  {String(idx + 1).padStart(2, "0")}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.12em]">
          <Link
            href="/resume"
            onClick={() => setMobileMenuOpen(false)}
            className="text-[var(--fg)] underline underline-offset-4"
          >
            Resume ↗
          </Link>
          <a
            href="https://github.com/ZAndrie"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--muted)] hover:text-[var(--fg)]"
          >
            GitHub ↗
          </a>
        </div>
      </div>

      {/* Mobile Bottom Thumb-Reach Floating Glass Pill */}
      <nav
        aria-label="Mobile Navigation"
        className="print:hidden md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-[1050] flex items-center gap-1 px-2.5 py-1.5 rounded-full studio-glass shadow-[0_14px_38px_rgba(0,0,0,0.35)] select-none"
      >
        <Link
          href="/#works"
          onClick={(e) => handleNavClick(e, { id: "works", href: "/#works" })}
          className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors ${
            pathname === "/" && activeId === "works"
              ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)]"
              : "text-[var(--fg)]"
          }`}
        >
          Work
        </Link>
        <Link
          href="/#contact"
          onClick={(e) => handleNavClick(e, { id: "contact", href: "/#contact" })}
          className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors ${
            pathname === "/" && activeId === "contact"
              ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)]"
              : "text-[var(--fg)]"
          }`}
        >
          Contact
        </Link>

        <span aria-hidden="true" className="w-px h-4 bg-[var(--border-strong)] mx-0.5" />

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[var(--fg)] cursor-pointer"
        >
          {theme === "dark" ? <Sun size={15} strokeWidth={1.8} /> : <Moon size={15} strokeWidth={1.8} />}
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          className="px-3 h-9 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] inline-flex items-center gap-1.5 text-[12px] font-medium cursor-pointer"
        >
          {mobileMenuOpen ? <X size={14} /> : <Menu size={14} />}
          <span>{mobileMenuOpen ? "Close" : "Menu"}</span>
        </button>
      </nav>
    </>
  );
}
