"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X, Keyboard } from "lucide-react";
import { getLenis, HOME_SECTION_IDS, jumpToSection } from "@/lib/smoothScroll";
import { applyThemeWithTransition, getStoredTheme } from "@/lib/theme";

export const OPEN_SHORTCUTS_EVENT = "za:open-shortcuts";

const NUMBER_SECTION_MAP: Record<string, string> = {
  "0": "home",
  "1": "works",
  "2": "about",
  "3": "skills",
  "4": "certificates",
  "5": "stack",
  "6": "blog",
  "7": "contact",
};

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  if (el.isContentEditable) return true;
  return Boolean(el.closest("input, textarea, select, [contenteditable='true'], .ql-editor"));
}

export default function KeyboardNavigation() {
  const pathname = usePathname();
  const [helpOpen, setHelpOpen] = useState(false);

  const isAdminOrLogin = pathname.startsWith("/admin") || pathname.startsWith("/login");

  // Lock Lenis smooth scroll while Shortcuts dialog is open
  useEffect(() => {
    if (!helpOpen) return;
    getLenis()?.stop();
    return () => {
      getLenis()?.start();
    };
  }, [helpOpen]);

  useEffect(() => {
    const onOpenEvent = () => setHelpOpen(true);
    window.addEventListener(OPEN_SHORTCUTS_EVENT, onOpenEvent);
    return () => window.removeEventListener(OPEN_SHORTCUTS_EVENT, onOpenEvent);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && helpOpen) {
        e.preventDefault();
        setHelpOpen(false);
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableTarget(e.target)) return;

      // `?` toggles the Keyboard Shortcuts cheat sheet modal
      if (e.key === "?") {
        e.preventDefault();
        setHelpOpen((prev) => !prev);
        return;
      }

      // If another modal dialog is open (e.g. Credentials lightbox or Admin edit modal), yield to it
      if (helpOpen || document.querySelector("[role='dialog']")) return;

      // `/` focuses the first visible search box (works on /blog and all Admin list pages)
      if (e.key === "/") {
        const searchInput = document.querySelector<HTMLInputElement>(
          "input[type='search'], input[placeholder*='Search']"
        );
        if (searchInput && searchInput.offsetParent !== null) {
          e.preventDefault();
          searchInput.focus();
          searchInput.select();
        }
        return;
      }

      if (isAdminOrLogin) return;

      // `t` toggles Dark / Light mode cleanly
      if (e.key === "t" || e.key === "T") {
        e.preventDefault();
        const current = getStoredTheme();
        applyThemeWithTransition(current === "dark" ? "light" : "dark");
        return;
      }

      // Homepage-only section shortcuts (`0`–`7`, `j` / `k`)
      if (pathname !== "/") return;

      if (NUMBER_SECTION_MAP[e.key]) {
        e.preventDefault();
        jumpToSection(NUMBER_SECTION_MAP[e.key], 0.45);
        return;
      }

      if (e.key === "j" || e.key === "J" || e.key === "k" || e.key === "K") {
        const target = e.target as HTMLElement | null;
        if (target?.closest("[role='grid']")) return;

        e.preventDefault();
        const y = window.scrollY;
        const refLine = y + Math.min(window.innerHeight * 0.36, 320);
        const presentSections = HOME_SECTION_IDS.filter((id) =>
          Boolean(document.getElementById(id))
        );
        let activeIdx = 0;
        for (let i = 0; i < presentSections.length; i++) {
          const el = document.getElementById(presentSections[i]);
          if (el && el.getBoundingClientRect().top + y <= refLine) {
            activeIdx = i;
          }
        }

        const dir = e.key === "j" || e.key === "J" ? 1 : -1;
        const nextIdx = Math.max(0, Math.min(presentSections.length - 1, activeIdx + dir));
        jumpToSection(presentSections[nextIdx], 0.45);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [helpOpen, pathname, isAdminOrLogin]);

  if (!helpOpen) return null;

  const shortcutGroups = [
    {
      title: "Carousels, Calendar & Lists",
      rows: [
        { keys: ["←", "→"], desc: "Browse Selected Work & Credentials carousels" },
        { keys: ["↑", "↓", "←", "→"], desc: "Navigate 52-week GitHub Contributions calendar grid" },
        { keys: ["PgUp", "PgDn"], desc: "Jump 4 weeks back / forward in Contributions grid" },
        { keys: ["↑", "↓"], desc: "Move through Experience & Affiliates timelines" },
        { keys: ["←", "→"], desc: "Switch certificates inside Lightbox or Pagination" },
      ],
    },
    {
      title: "Page & Quick Actions",
      rows: [
        { keys: ["1", "–", "7"], desc: "Jump to Work, About, Services, Credentials, Stack, Devlogs, Contact" },
        { keys: ["0"], desc: "Jump back to top Hero" },
        { keys: ["J", "K"], desc: "Step to next / previous section" },
        { keys: ["T"], desc: "Toggle Dark / Light theme" },
        { keys: ["/"], desc: "Focus search bar on Devlogs & Admin pages" },
        { keys: ["Esc"], desc: "Close open modals or drawers" },
      ],
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
      onClick={() => setHelpOpen(false)}
      className="fixed inset-0 z-[10010] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[580px] max-h-[88dvh] overflow-y-auto rounded-[22px] bg-[var(--surface)] text-[var(--fg)] border border-[var(--border-strong)] shadow-2xl p-6 sm:p-8 flex flex-col gap-6"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] flex items-center justify-center text-[var(--fg)]">
              <Keyboard size={16} strokeWidth={1.7} />
            </span>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                Navigation Access
              </p>
              <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] leading-tight">
                Keyboard Shortcuts
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setHelpOpen(false)}
            aria-label="Close keyboard shortcuts"
            className="w-9 h-9 rounded-full border border-[var(--border-strong)] flex items-center justify-center text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] transition-colors cursor-pointer shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        <div className="flex flex-col gap-6">
          {shortcutGroups.map((group) => (
            <div key={group.title} className="flex flex-col gap-2.5">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--subtle)]">
                {group.title}
              </h3>
              <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
                {group.rows.map((row) => (
                  <div
                    key={row.desc}
                    className="py-2.5 flex items-center justify-between gap-4 text-[13px]"
                  >
                    <span className="text-[var(--muted)] leading-snug">{row.desc}</span>
                    <span className="flex items-center gap-1 shrink-0">
                      {row.keys.map((k, idx) =>
                        k === "–" ? (
                          <span key={idx} className="text-[11px] text-[var(--subtle)] px-0.5">
                            –
                          </span>
                        ) : (
                          <kbd
                            key={idx}
                            className="min-w-[24px] px-1.5 py-0.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg)] font-mono text-[10px] text-[var(--fg)] text-center"
                          >
                            {k}
                          </kbd>
                        )
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--subtle)] text-center">
          Shortcuts pause automatically while typing in inputs · Press ? anytime
        </p>
      </div>
    </div>
  );
}
