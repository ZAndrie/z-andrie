"use client";

import { useState, useEffect, useCallback } from "react";
import { signOut, SessionProvider } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  Briefcase,
  Users,
  Award,
  FileText,
  Mail,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from "lucide-react";
import {
  applyThemeWithTransition,
  getStoredTheme,
  THEME_CHANGE_EVENT,
  type ThemeMode,
} from "@/lib/theme";
import { AdminToastProvider } from "@/components/admin/AdminToast";

const NAV_LINKS = [
  { href: "/admin", label: "Overview", num: "01", icon: LayoutDashboard },
  { href: "/admin/projects", label: "Projects", num: "02", icon: FolderKanban },
  { href: "/admin/expertise", label: "Expertise", num: "03", icon: Briefcase },
  { href: "/admin/affiliates", label: "Affiliates", num: "04", icon: Users },
  { href: "/admin/certificates", label: "Credentials", num: "05", icon: Award },
  { href: "/admin/blog", label: "Devlogs", num: "06", icon: FileText },
  { href: "/admin/messages", label: "Messages", num: "07", icon: Mail },
];

function getSectionLabel(pathname: string): string {
  if (pathname === "/admin") return "Overview";
  const seg = pathname.replace("/admin/", "").split("/")[0];
  const map: Record<string, string> = {
    projects: "Projects",
    expertise: "Expertise",
    affiliates: "Affiliates",
    certificates: "Credentials",
    blog: "Devlogs",
    messages: "Messages",
  };
  return map[seg] || seg;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setTheme(getStoredTheme());
    const onTheme = (e: Event) => {
      const next = (e as CustomEvent<ThemeMode>).detail;
      if (next === "light" || next === "dark") setTheme(next);
    };
    window.addEventListener(THEME_CHANGE_EVENT, onTheme);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, onTheme);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setPendingHref(null);
  }, [pathname]);

  const toggleTheme = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const next: ThemeMode = theme === "light" ? "dark" : "light";
      setTheme(next);
      applyThemeWithTransition(next, e);
    },
    [theme]
  );

  const sectionLabel = getSectionLabel(pathname);

  return (
    <SessionProvider>
      <AdminToastProvider>
        <div className="flex min-h-screen w-full bg-[var(--bg)] text-[var(--fg)] antialiased font-sans relative">
        {/* Mobile Drawer Backdrop */}
        {mobileOpen && (
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-40 bg-black/45 lg:hidden"
          />
        )}

        {/* Calm Editorial Monochrome Sidebar */}
        <aside
          className={`fixed lg:sticky top-0 left-0 z-50 lg:z-30 h-screen w-64 shrink-0 bg-[var(--bg)] border-r border-[var(--border)] flex flex-col justify-between transition-transform duration-300 ease-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
        >
          <div>
            {/* Brand Wordmark */}
            <div className="h-[72px] flex items-center justify-between px-6 border-b border-[var(--border)]">
              <Link href="/" prefetch={false} className="group flex flex-col">
                <span className="font-display text-[22px] leading-none tracking-[-0.025em] text-[var(--fg)] group-hover:opacity-70 transition-opacity">
                  z. andrie.
                </span>
                <span className="text-[11px] text-[var(--muted)] mt-1">
                  Portfolio Admin
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
                className="lg:hidden w-11 h-11 -mr-2 flex items-center justify-center text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Clean Editorial Navigation */}
            <nav aria-label="Admin Navigation" className="p-4 flex flex-col gap-1">
              <div className="px-3 py-2 text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Workspace
              </div>

              {NAV_LINKS.map((link) => {
                const Icon = link.icon;
                const matchesRoute =
                  link.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(link.href);
                const isActive = pendingHref ? pendingHref === link.href : matchesRoute;
                const isLoading = pendingHref === link.href && !matchesRoute;

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => {
                      if (!matchesRoute) setPendingHref(link.href);
                    }}
                    className={`min-h-[44px] flex items-center justify-between px-3.5 py-2 rounded-full text-[13px] active:scale-[0.98] transition-[background-color,color,transform] duration-150 ${
                      isActive
                        ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] font-medium"
                        : "text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-elevated)]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon size={15} strokeWidth={1.75} />
                      <span>{link.label}</span>
                    </span>
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        isLoading ? "animate-pulse opacity-90" : isActive ? "opacity-70" : "opacity-50"
                      }`}
                    >
                      {isLoading ? "…" : link.num}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer Actions */}
          <div className="p-4 border-t border-[var(--border)] flex flex-col gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
              className="w-full min-h-[40px] flex items-center justify-between px-3.5 py-2 rounded-full border border-[var(--border)] hover:border-[var(--border-strong)] text-[12px] text-[var(--fg)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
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
                <span className="relative inline-block overflow-hidden h-[1.3em] leading-[1.3em]">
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
              <span className="text-[11px] text-[var(--muted)] capitalize">{theme}</span>
            </button>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-between px-3.5 py-2 rounded-full border border-[var(--border)] hover:border-[var(--border-strong)] text-[12px] text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-elevated)] transition-colors"
            >
              <span>View live site</span>
              <ExternalLink size={12} />
            </a>

            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-full text-[12px] text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
            >
              <LogOut size={13} />
              <span>Sign out</span>
            </button>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <div className="flex-1 min-w-0 min-h-screen flex flex-col">
          {/* Calm Top Bar */}
          <header className="h-[72px] border-b border-[var(--border)] px-5 sm:px-8 md:px-10 flex items-center justify-between bg-[var(--bg)]/90 backdrop-blur-sm sticky top-0 z-20">
            <div className="flex items-center gap-3 text-[13px]">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="lg:hidden w-11 h-11 -ml-2.5 flex items-center justify-center text-[var(--fg)] cursor-pointer"
              >
                <Menu size={18} />
              </button>
              <span className="text-[var(--muted)]">Admin</span>
              <span className="text-[var(--border-strong)]">/</span>
              <span className="text-[var(--fg)] font-medium">{sectionLabel}</span>
            </div>

            <div className="flex items-center gap-3 text-[12px] text-[var(--muted)]">
              <span className="text-[var(--fg)] font-medium">Z Andrie</span>
            </div>
          </header>

          <div className="w-full max-w-[1160px] mx-auto px-5 sm:px-8 md:px-10 py-8 md:py-12">
            {children}
          </div>
        </div>
      </div>
      </AdminToastProvider>
    </SessionProvider>
  );
}
