"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { jumpToSection } from "@/lib/smoothScroll";

const NAV_COL = [
  { name: "Home", href: "/" },
  { name: "About", href: "/#about" },
  { name: "Works", href: "/#works" },
  { name: "Skills", href: "/#skills" },
  { name: "Devlogs", href: "/blog" },
];

const SOCIAL_COL = [
  { name: "GitHub", href: "https://github.com/ZAndrie" },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/z-andrie-barraba-474428401/" },
  { name: "Instagram", href: "https://www.instagram.com/4ndr_eiiz/" },
  { name: "Wattpad", href: "https://www.wattpad.com/user/RexSkyler" },
];

const ARCHIVE_COL = [
  { name: "Resume / CV", href: "/resume" },
  { name: "Affiliates", href: "/#affiliates" },
  { name: "Credentials Archive", href: "https://github.com/ZAndrie/portfolio-contents/tree/main/certificates" },
  { name: "Selected Works", href: "/works" },
  { name: "Trajectory", href: "/#expertise" },
  { name: "Contact", href: "/#contact" },
];

export default function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin") || pathname.startsWith("/login")) {
    return null;
  }

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (pathname !== "/") return;
    if (href === "/") {
      e.preventDefault();
      jumpToSection("home", 0.8);
      return;
    }
    if (href.startsWith("/#")) {
      const id = href.slice(2);
      if (id && document.getElementById(id)) {
        e.preventDefault();
        jumpToSection(id, 0.8);
      }
    }
  };

  return (
    <footer className="print:hidden relative z-10 bg-[var(--footer-bg)]/90 backdrop-blur-[1px] text-[var(--footer-fg)] px-5 sm:px-6 md:px-14 pb-16 sm:pb-12">
      <div className="max-w-[1160px] mx-auto">
        {/* Top Hairline Divider */}
        <div className="border-t border-[var(--footer-border)] pt-12 sm:pt-14 pb-12 sm:pb-16">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-10 max-w-[780px]">
            <div>
              <h3 className="font-display text-[22px] sm:text-[24px] text-[var(--footer-fg)] mb-3 sm:mb-4">
                Website
              </h3>
              <ul className="space-y-0 sm:space-y-1 text-[14px] text-[var(--footer-muted)]">
                {NAV_COL.map((item) => (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      onClick={(e) => handleLinkClick(e, item.href)}
                      className="min-h-[44px] sm:min-h-[30px] inline-flex items-center hover:text-[var(--footer-fg)] transition-colors"
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-[22px] sm:text-[24px] text-[var(--footer-fg)] mb-3 sm:mb-4">
                Socials
              </h3>
              <ul className="space-y-0 sm:space-y-1 text-[14px] text-[var(--footer-muted)]">
                {SOCIAL_COL.map((item) => (
                  <li key={item.name}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[44px] sm:min-h-[30px] inline-flex items-center hover:text-[var(--footer-fg)] transition-colors"
                    >
                      {item.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="font-display text-[22px] sm:text-[24px] text-[var(--footer-fg)] mb-3 sm:mb-4">
                Archive
              </h3>
              <ul className="space-y-0 sm:space-y-1 text-[14px] text-[var(--footer-muted)]">
                {ARCHIVE_COL.map((item) => (
                  <li key={item.name}>
                    {item.href.startsWith("http") ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noreferrer"
                        className="min-h-[44px] sm:min-h-[30px] inline-flex items-center hover:text-[var(--footer-fg)] transition-colors"
                      >
                        {item.name}
                      </a>
                    ) : (
                      <Link
                        href={item.href}
                        onClick={(e) => handleLinkClick(e, item.href)}
                        className="min-h-[44px] sm:min-h-[30px] inline-flex items-center hover:text-[var(--footer-fg)] transition-colors"
                      >
                        {item.name}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Monumental Full-Width Times New Roman Wordmark */}
        <div className="py-5 sm:py-6 md:py-10 select-none overflow-hidden">
          <p className="font-display text-[clamp(3rem,15.5vw,13.5rem)] leading-[0.88] tracking-[-0.035em] text-[var(--footer-fg)]/90">
            z. andrie.
          </p>
        </div>

        {/* Bottom Hairline Legal & Copyright Bar */}
        <div className="border-t border-[var(--footer-border)] pt-5 sm:pt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 text-[12px] text-[var(--footer-muted)] pr-14 sm:pr-16">
          <p>&copy; {new Date().getFullYear()} Z Andrie. All rights reserved.</p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
            <span>Digos City, Philippines</span>
            <Link
              href="/admin"
              prefetch={false}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center hover:text-[var(--footer-fg)] underline underline-offset-4 transition-colors"
              title="Admin Portal"
            >
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
