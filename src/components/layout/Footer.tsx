"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

const SOCIAL_LINKS = [
  { name: "GitHub", href: "https://github.com/ZAndrie" },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/z-andrie-barraba-474428401/" },
  { name: "Instagram", href: "https://www.instagram.com/4ndr_eiiz/" },
  { name: "Wattpad", href: "https://www.wattpad.com/user/RexSkyler" },
];

export default function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin") || pathname.startsWith("/login")) {
    return null;
  }

  return (
    <footer className="relative z-10 bg-[var(--bg)] text-[var(--muted)] border-t border-[var(--border)] px-6 md:px-12 py-8">
      <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 font-mono text-[10px] tracking-[0.16em] uppercase">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-[var(--fg)]">&copy; {new Date().getFullYear()} Z. Andrie</span>
          <span className="text-[var(--subtle)]">·</span>
          <span>Digos City, PH</span>
          <span className="text-[var(--subtle)]">·</span>
          <Link
            href="/admin"
            prefetch={false}
            className="text-[var(--subtle)] hover:text-[var(--fg)] transition-colors"
            title="Admin Portal"
          >
            Admin
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-5 sm:pr-24">
          {SOCIAL_LINKS.map((link) => (
            <a
              key={link.name}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--muted)] hover:text-[var(--fg)] transition-colors inline-flex items-center gap-1"
            >
              <span>{link.name}</span>
              <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
