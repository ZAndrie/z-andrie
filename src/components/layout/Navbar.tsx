"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { scrollToTarget } from "@/lib/smoothScroll";
import {
  applyTheme,
  getStoredTheme,
  THEME_CHANGE_EVENT,
  type ThemeMode,
} from "@/lib/theme";

interface NavLink {
  id: string;
  name: string;
  href: string;
}

const NAV_LINKS: NavLink[] = [
  { id: "about", name: "About", href: "/#about" },
  { id: "works", name: "Works", href: "/#works" },
  { id: "skills", name: "Skills", href: "/#skills" },
  { id: "expertise", name: "Trajectory", href: "/#expertise" },
  { id: "certificates", name: "Credentials", href: "/#certificates" },
  { id: "contact", name: "Contact", href: "/#contact" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [localTime, setLocalTime] = useState("");
  const pathname = usePathname();

  // Sync theme state with DOM attribute set before paint
  useEffect(() => {
    setTheme(getStoredTheme());
    const handleThemeEvent = (e: Event) => {
      const next = (e as CustomEvent<ThemeMode>).detail;
      if (next === "dark" || next === "light") setTheme(next);
    };
    window.addEventListener(THEME_CHANGE_EVENT, handleThemeEvent);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, handleThemeEvent);
  }, []);

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
  }, [theme]);

  // Philippine local time (GMT+8) for mobile drawer
  useEffect(() => {
    const updateTime = () => {
      try {
        const formatted = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Manila",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date());
        setLocalTime(`${formatted} GMT+8`);
      } catch {
        setLocalTime("GMT+8");
      }
    };
    updateTime();
    const interval = setInterval(updateTime, 20000);
    return () => clearInterval(interval);
  }, []);

  // Section observer for understated active underline
  useEffect(() => {
    const sections = [
      "home",
      "about",
      "works",
      "skills",
      "expertise",
      "certificates",
      "blog",
      "contact",
    ];
    const handleIntersect: IntersectionObserverCallback = (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id);
        }
      });
    };

    const observer = new IntersectionObserver(handleIntersect, {
      rootMargin: "-25% 0px -65% 0px",
    });

    sections.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [pathname]);

  // Lock background scroll while drawer is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const handleNavClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, link: { id: string; href: string }) => {
      e.preventDefault();
      setMenuOpen(false);
      document.body.style.overflow = "";

      if (pathname === "/" || pathname === "") {
        if (link.id === "home") {
          scrollToTarget(0, { duration: 0.7 });
          history.pushState(null, "", "/");
        } else {
          const el = document.getElementById(link.id);
          if (el) {
            scrollToTarget(el, { duration: 0.7 });
            history.pushState(null, "", link.href);
          }
        }
      } else {
        window.location.href = link.href;
      }
    },
    [pathname]
  );

  if (pathname.startsWith("/admin") || pathname.startsWith("/login")) {
    return null;
  }

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-[1000] h-16 bg-[var(--bg)]/90 backdrop-blur-md border-b border-[var(--border)] select-none transition-colors duration-300">
        <div className="max-w-[1440px] h-full mx-auto px-6 md:px-12 flex items-center justify-between gap-6">
          {/* Editorial Times New Roman Wordmark */}
          <Link
            href="/#home"
            onClick={(e) => handleNavClick(e, { id: "home", href: "/#home" })}
            className="group inline-flex items-baseline gap-0.5 text-[var(--fg)] cursor-pointer shrink-0"
            title="Z Andrie — Home"
          >
            <span className="font-display text-[22px] md:text-[24px] leading-none tracking-[-0.02em] group-hover:opacity-70 transition-opacity">
              Z. Andrie
            </span>
            <span className="text-[11px] font-serif text-[var(--muted)] ml-0.5">©</span>
          </Link>

          {/* Desktop Unadorned Monospace Navigation */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-7 font-mono text-[11px] tracking-[0.14em] uppercase"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <Link
                  key={link.id}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link)}
                  className={`relative py-1 transition-colors duration-200 ${
                    isActive
                      ? "text-[var(--fg)]"
                      : "text-[var(--muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  <span>{link.name}</span>
                  <span
                    className={`absolute left-0 right-0 -bottom-[2px] h-[1px] bg-[var(--fg)] transition-transform duration-300 origin-left ${
                      isActive ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Right Editorial Controls */}
          <div className="flex items-center gap-2.5 font-mono text-[10px] tracking-[0.16em] uppercase">
            <Link
              href="/#blog"
              onClick={(e) => handleNavClick(e, { id: "blog", href: "/#blog" })}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full editorial-pill cursor-pointer"
            >
              <span>Devlogs</span>
              <span aria-hidden="true">↗</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full editorial-pill cursor-pointer"
            >
              {theme === "dark" ? (
                <>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    className="w-3.5 h-3.5"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                  </svg>
                  <span>Light</span>
                </>
              ) : (
                <>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    className="w-3.5 h-3.5"
                    aria-hidden="true"
                  >
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                  <span>Dark</span>
                </>
              )}
            </button>

            {/* Mobile Menu Trigger */}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
              className="lg:hidden px-3.5 py-1.5 rounded-full editorial-pill cursor-pointer"
            >
              {menuOpen ? "Close" : "Menu"}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Editorial Navigation Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Site Navigation"
        className={`fixed inset-0 z-[9999] bg-[var(--bg)] text-[var(--fg)] transition-all duration-300 ease-out flex flex-col justify-between px-6 py-6 md:px-12 ${
          menuOpen
            ? "opacity-100 pointer-events-auto translate-y-0"
            : "opacity-0 pointer-events-none -translate-y-3"
        }`}
      >
        <div className="w-full max-w-[1440px] mx-auto flex justify-between items-center border-b border-[var(--border)] pb-4">
          <span className="font-display text-2xl">Z. Andrie©</span>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className="px-4 py-1.5 rounded-full editorial-pill font-mono text-[10px] tracking-[0.16em] uppercase cursor-pointer"
          >
            Close ✕
          </button>
        </div>

        <div className="w-full max-w-[1440px] mx-auto my-auto py-8 flex flex-col">
          {[...NAV_LINKS, { id: "blog", name: "Devlogs", href: "/#blog" }].map((link, i) => (
            <Link
              key={link.id}
              href={link.href}
              onClick={(e) => handleNavClick(e, link)}
              className="group flex items-baseline justify-between py-3.5 border-b border-[var(--border)] hover:border-[var(--fg)] transition-colors"
            >
              <span className="font-display text-[38px] sm:text-[48px] leading-none text-[var(--fg)] group-hover:text-[var(--accent)] group-hover:translate-x-2 transition-all">
                {link.name}
              </span>
              <span className="font-mono text-[11px] text-[var(--muted)] tracking-[0.16em]">
                {String(i + 1).padStart(2, "0")} ↗
              </span>
            </Link>
          ))}
        </div>

        <div className="w-full max-w-[1440px] mx-auto border-t border-[var(--border)] pt-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 font-mono text-[11px] tracking-[0.12em] uppercase text-[var(--muted)]">
          <span>Digos City, PH · {localTime || "GMT+8"}</span>
          <a
            href="mailto:zandriebarraba.1305@gmail.com"
            className="text-[var(--fg)] hover:text-[var(--accent)] transition-colors lowercase tracking-normal"
          >
            zandriebarraba.1305@gmail.com
          </a>
        </div>
      </div>
    </>
  );
}
