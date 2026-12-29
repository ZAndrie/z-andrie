"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { jumpToSection } from "@/lib/smoothScroll";
import {
  applyThemeWithTransition,
  getStoredTheme,
  THEME_CHANGE_EVENT,
  type ThemeMode,
} from "@/lib/theme";

const MENU_LINKS = [
  { id: "home", name: "Home", href: "/" },
  { id: "about", name: "About", href: "/#about" },
  { id: "works", name: "Works", href: "/#works" },
  { id: "skills", name: "Skills", href: "/#skills" },
  { id: "affiliates", name: "Affiliates", href: "/#affiliates" },
  { id: "certificates", name: "Credentials", href: "/#certificates" },
  { id: "blog", name: "Devlogs", href: "/#blog" },
  { id: "contact", name: "Contact", href: "/#contact" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setTheme(getStoredTheme());
    const onTheme = (e: Event) => {
      const next = (e as CustomEvent<ThemeMode>).detail;
      if (next === "light" || next === "dark") setTheme(next);
    };
    window.addEventListener(THEME_CHANGE_EVENT, onTheme);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, onTheme);
  }, []);

  // Close drawer on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const toggleTheme = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const next: ThemeMode = theme === "light" ? "dark" : "light";
      setTheme(next);
      applyThemeWithTransition(next, e);
    },
    [theme]
  );

  const handleNavClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, link: { id: string; href: string }) => {
      e.preventDefault();
      setOpen(false);

      if (pathname === "/" || pathname === "") {
        jumpToSection(link.id, 0.45);
      } else {
        router.push(link.href);
      }
    },
    [pathname, router]
  );

  if (pathname.startsWith("/admin") || pathname.startsWith("/login")) {
    return null;
  }

  const isResumePage = pathname === "/resume";

  return (
    <>
      {/* Top-Left Minimal Wordmark (scrolls naturally with page, zero heavy header chrome) */}
      <div className="print:hidden absolute top-0 left-0 right-0 z-[900] pointer-events-none select-none">
        <div className="w-full px-4 sm:px-6 md:px-14 pt-4 sm:pt-5 md:pt-7 flex items-center justify-between">
          <Link
            href="/"
            onClick={(e) => handleNavClick(e, { id: "home", href: "/" })}
            data-magnetic
            className="pointer-events-auto min-h-[44px] inline-flex items-center font-display text-[18px] sm:text-[20px] md:text-[22px] tracking-[-0.02em] text-[var(--fg)] hover:opacity-65 transition-opacity"
          >
            z. andrie.
          </Link>
        </div>
      </div>

      {/* Dimmed Backdrop Overlay when Morphing Menu is Open (pure GPU opacity) */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`print:hidden fixed inset-0 z-[1040] bg-black/45 transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity] ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Top-Right Floating Controls: Resume Pill + GPU Clip-Path Morphing Menu */}
      <div className="print:hidden fixed top-4 right-4 sm:top-5 sm:right-5 md:top-7 md:right-10 z-[1050] select-none pointer-events-none">
        {/* Outlined Monochrome Resume Pill alongside open + */}
        <Link
          href={isResumePage ? "/" : "/resume"}
          prefetch
          data-magnetic
          aria-label={isResumePage ? "Back to portfolio" : "View Resume"}
          className={`absolute top-0 right-[100px] sm:right-[122px] h-[44px] sm:h-[46px] px-3.5 sm:px-5 rounded-full inline-flex items-center gap-1.5 whitespace-nowrap text-[12px] sm:text-[13px] tracking-[-0.01em] bg-[var(--bg)]/95 text-[var(--fg)] border border-[var(--border-strong)] shadow-[0_10px_24px_rgba(0,0,0,0.08)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] active:scale-[0.97] transition-[background-color,color,border-color,opacity,transform] duration-200 ease-out will-change-[transform,opacity] cursor-pointer ${
            open
              ? "opacity-0 translate-x-2 pointer-events-none"
              : "opacity-100 translate-x-0 pointer-events-auto"
          }`}
        >
          <span>{isResumePage ? "← Portfolio" : "Resume"}</span>
          {!isResumePage && (
            <span aria-hidden="true" className="text-[11px] leading-none opacity-70">
              ↗
            </span>
          )}
        </Link>

        {/* Static Shadow Layers (pure GPU opacity swap — zero shadow re-rasterization during morph) */}
        <div
          aria-hidden="true"
          className={`absolute top-0 right-0 w-[92px] sm:w-[112px] h-[44px] sm:h-[46px] rounded-full shadow-[0_12px_28px_rgba(0,0,0,0.2)] transition-opacity duration-200 pointer-events-none ${
            open ? "opacity-0" : "opacity-100"
          }`}
        />
        <div
          aria-hidden="true"
          className={`absolute top-0 right-0 w-[min(340px,calc(100vw-2rem))] h-[min(540px,calc(100dvh-2rem))] rounded-[28px] shadow-[0_24px_56px_rgba(0,0,0,0.26)] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none ${
            open ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Signature Morphing Pill -> Rounded Card (fixed layout box animated purely via GPU clip-path) */}
        <div
          id="primary-nav-panel"
          data-lenis-prevent
          data-open={open ? "true" : "false"}
          className={`editorial-menu-morph relative w-[min(340px,calc(100vw-2rem))] h-[min(540px,calc(100dvh-2rem))] rounded-[28px] bg-[var(--inverse-bg)] text-[var(--inverse-fg)] border border-white/15 ${
            open ? "pointer-events-auto" : "pointer-events-none"
          }`}
        >
          {/* Top-Right Control: Full 'open +' pill when closed -> Fixed '×' button when open (zero icon jump) */}
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-controls="primary-nav-panel"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            className={`pointer-events-auto absolute top-0 right-0 z-20 h-[44px] sm:h-[46px] rounded-full flex items-center justify-end cursor-pointer text-[12px] sm:text-[13px] tracking-[-0.01em] active:scale-[0.97] transition-[opacity,transform] duration-150 ${
              open ? "w-[44px] sm:w-[46px] hover:opacity-65" : "w-[92px] sm:w-[112px] pl-4 sm:pl-5"
            }`}
          >
            <span
              className={`mr-auto transition-[opacity,transform] duration-150 ease-out ${
                open
                  ? "opacity-0 -translate-x-1 pointer-events-none w-0 overflow-hidden"
                  : "opacity-100 translate-x-0"
              }`}
            >
              open
            </span>

            <span
              aria-hidden="true"
              className="w-[44px] sm:w-[46px] h-[44px] sm:h-[46px] shrink-0 flex items-center justify-center"
            >
              <span
                className={`leading-none font-light inline-block transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  open ? "text-[22px] rotate-45" : "text-[18px] rotate-0"
                }`}
              >
                +
              </span>
            </span>
          </button>

          {/* Expanded Navigation Links (pre-laid-out inside fixed container — zero reflow while morphing) */}
          <div
            aria-hidden={!open}
            inert={!open ? true : undefined}
            className="h-full pt-[52px] overflow-y-auto overscroll-contain no-scrollbar"
          >
            <nav
              aria-label="Primary Navigation"
              className={`px-6 sm:px-7 pt-1 pb-5 flex flex-col justify-between min-h-full transition-opacity duration-200 ease-out ${
                open ? "opacity-100 delay-[40ms]" : "opacity-0 delay-0"
              }`}
            >
              <div>
                <div className="pb-2.5 mb-2 border-b border-current/15 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] opacity-50">
                  <span>Contents</span>
                  <span>Ed. 2026</span>
                </div>

                <ul className="flex flex-col gap-0.5">
                  {MENU_LINKS.map((link, idx) => (
                    <li
                      key={link.id}
                      style={{ transitionDelay: open ? `${45 + idx * 18}ms` : "0ms" }}
                      className={`transition-[opacity,transform] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[transform,opacity] ${
                        open ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
                      }`}
                    >
                      <Link
                        href={link.href}
                        onClick={(e) => handleNavClick(e, link)}
                        className="group min-h-[44px] flex items-center justify-between py-1 font-display text-[26px] sm:text-[30px] leading-[1.12] tracking-[-0.02em] hover:italic hover:translate-x-1.5 transition-transform duration-150"
                      >
                        <span>{link.name}</span>
                        <span className="font-mono tabular-nums text-[11px] opacity-40 group-hover:opacity-90 transition-opacity">
                          0{idx + 1}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Quiet Theme Switch + Location inside Menu Footer */}
              <div
                style={{ transitionDelay: open ? "160ms" : "0ms" }}
                className={`pt-3 mt-2 border-t border-current/15 flex items-center justify-between text-[12px] transition-[opacity,transform] duration-200 ease-out ${
                  open ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1.5"
                }`}
              >
                <span className="opacity-55">Digos City, PH</span>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
                  className="group min-h-[44px] inline-flex items-center gap-2 px-1 opacity-85 hover:opacity-100 cursor-pointer transition-opacity"
                >
                  {/* Monochrome Rotating Half-Disc Contrast Glyph */}
                  <span
                    aria-hidden="true"
                    className={`inline-flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      theme === "dark" ? "rotate-180" : "rotate-0"
                    }`}
                  >
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
                      <path d="M8 1.5A6.5 6.5 0 0 1 8 14.5V1.5Z" fill="currentColor" />
                    </svg>
                  </span>
                  <span className="inline-block border-b border-current/55 pb-[1px]">
                    <span className="relative block overflow-hidden h-[1.3em] leading-[1.3em]">
                      <span
                        className={`flex flex-col transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          theme === "dark" ? "-translate-y-1/2" : "translate-y-0"
                        }`}
                      >
                        <span>Dark mode</span>
                        <span>Light mode</span>
                      </span>
                    </span>
                  </span>
                </button>
              </div>
            </nav>
          </div>
        </div>
      </div>
    </>
  );
}
