"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { certificatesData, Certificate } from "@/data/certificates";
import { toSafeExternalUrl } from "@/lib/urlSafety";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const PER_PAGE = 3;

export default function Certificates({
  certificates = [],
}: {
  certificates?: Certificate[];
}) {
  const items = useMemo(
    () => (certificates && certificates.length > 0 ? certificates : certificatesData),
    [certificates]
  );

  // Build real issuer highlight badges directly from verified records
  const issuerHighlights = useMemo(() => {
    const groups = new Map<string, Certificate[]>();
    for (const cert of items) {
      const key = (cert.issuer || "Verified").trim();
      const arr = groups.get(key) || [];
      arr.push(cert);
      groups.set(key, arr);
    }
    return Array.from(groups.entries())
      .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
      .map(([issuer, certs]) => ({
        issuer,
        count: certs.length,
        latestDate: certs[0]?.date || "Verified",
        sampleTitle: certs[0]?.title || issuer,
      }));
  }, [items]);

  const [selectedIssuer, setSelectedIssuer] = useState<string>("All");
  const [page, setPage] = useState(0);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [activeModalCert, setActiveModalCert] = useState<Certificate | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const filteredItems = useMemo(() => {
    if (selectedIssuer === "All") return items;
    return items.filter((c) => (c.issuer || "Verified").trim() === selectedIssuer);
  }, [items, selectedIssuer]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PER_PAGE));

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-cert-rule",
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.55,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 98%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-cert-head",
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.42,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 98%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-cert-badge",
          { opacity: 0.2, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.44,
            stagger: 0.05,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 96%",
              once: true,
            },
          }
        );
      });
    },
    { scope: sectionRef }
  );

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Snappy gallery aperture wipe reveal on each certificate image frame
        gsap.fromTo(
          ".gsap-cert-frame",
          { clipPath: "inset(100% 0 0 0)" },
          {
            clipPath: "inset(0% 0 0 0)",
            duration: 0.56,
            stagger: 0.06,
            ease: "power3.out",
            clearProps: "clipPath",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 96%",
              once: true,
            },
          }
        );

        // Text metadata staggered rise
        gsap.fromTo(
          ".gsap-cert-copy",
          { opacity: 0.2, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.48,
            stagger: 0.06,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 96%",
              once: true,
            },
          }
        );

        // 1:1 scroll-locked inner-frame photographic vertical parallax
        gsap.utils.toArray<HTMLElement>(".gsap-cert-parallax").forEach((imgWrap) => {
          gsap.fromTo(
            imgWrap,
            { yPercent: -6 },
            {
              yPercent: 6,
              ease: "none",
              scrollTrigger: {
                trigger: imgWrap,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            }
          );
        });
      });

      // Desktop-only 1:1 stepped vertical depth cascade across the 3 gallery columns
      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".gsap-cert-track").forEach((card, i) => {
          const fromY = 12 + i * 18;
          const toY = -(8 + i * 12);
          gsap.fromTo(
            card,
            { y: fromY },
            {
              y: toY,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            }
          );
        });
      });
    },
    { scope: sectionRef, dependencies: [page, selectedIssuer] }
  );

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(id);
  }, [selectedIssuer, page]);

  useEffect(() => {
    if (!activeModalCert) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveModalCert(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeModalCert]);

  const start = page * PER_PAGE;
  const visibleCerts = filteredItems.slice(start, start + PER_PAGE);

  const prevPage = () => setPage((p) => (p === 0 ? totalPages - 1 : p - 1));
  const nextPage = () => setPage((p) => (p === totalPages - 1 ? 0 : p + 1));

  const handleSelectIssuer = (issuer: string) => {
    setSelectedIssuer((curr) => (curr === issuer ? "All" : issuer));
    setPage(0);
  };

  return (
    <section
      ref={sectionRef}
      id="certificates"
      className="pt-20 pb-16 sm:py-24 md:py-32 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10 overflow-x-clip"
    >
      <div className="max-w-[1160px] mx-auto">
        {/* Quiet Micro-Label + Animated Hairline */}
        <div className="relative pb-3 flex items-center justify-between text-[13px] text-[var(--muted)]">
          <span className="gsap-cert-head">Verified credentials</span>
          <a
            href="https://github.com/ZAndrie/portfolio-contents/tree/main/certificates"
            target="_blank"
            rel="noopener noreferrer"
            className="gsap-cert-head min-h-[44px] inline-flex items-center hover:text-[var(--fg)] transition-colors"
          >
            All {items.length} records ↗
          </a>
          <div
            aria-hidden="true"
            className="gsap-cert-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
          />
        </div>

        {/* Heading + Filter Reset */}
        <div className="pt-8 sm:pt-10 pb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h2 className="gsap-cert-head font-display text-[clamp(2.1rem,5vw,3.6rem)] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
            Certifications &amp; honors.
          </h2>
          {selectedIssuer !== "All" && (
            <button
              type="button"
              onClick={() => {
                setSelectedIssuer("All");
                setPage(0);
              }}
              className="self-start sm:self-auto min-h-[36px] px-4 rounded-full border border-[var(--border-strong)] text-[12px] text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] transition-colors cursor-pointer"
            >
              Show all issuers ({items.length})
            </button>
          )}
        </div>

        {/* Outlined Monochrome Verified Issuer Highlight Badges (Interactive Filter Tiles) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-12 sm:mb-14">
          {issuerHighlights.slice(0, 6).map((hl) => {
            const isSelected = selectedIssuer === hl.issuer;
            return (
              <button
                key={hl.issuer}
                type="button"
                onClick={() => handleSelectIssuer(hl.issuer)}
                aria-pressed={isSelected}
                className={`gsap-cert-badge group text-left p-4 sm:p-5 border transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                  isSelected
                    ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] border-[var(--inverse-bg)]"
                    : "bg-[var(--bg)]/65 backdrop-blur-[2px] text-[var(--fg)] border-[var(--border)] hover:border-[var(--fg)]"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`w-7 h-7 rounded-full border flex items-center justify-center text-[11px] shrink-0 mt-0.5 ${
                      isSelected
                        ? "border-current/40 text-current"
                        : "border-[var(--border-strong)] text-[var(--fg)]"
                    }`}
                  >
                    ✓
                  </span>
                  <div className="min-w-0">
                    <span
                      className={`block font-mono text-[10px] uppercase tracking-[0.14em] mb-1 ${
                        isSelected ? "opacity-75" : "text-[var(--muted)]"
                      }`}
                    >
                      {hl.count === 1 ? "1 Verified Record" : `${hl.count} Verified Records`}
                    </span>
                    <span className="block font-display text-[20px] leading-[1.15] truncate group-hover:italic transition-all">
                      {hl.issuer}
                    </span>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`text-[12px] shrink-0 mt-1 transition-transform ${
                    isSelected
                      ? "opacity-90"
                      : "text-[var(--muted)] group-hover:text-[var(--fg)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  }`}
                >
                  {isSelected ? "×" : "↗"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Clean Unboxed 3-Column Certificate Gallery Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-10">
          {visibleCerts.map((item, idx) => {
            const globalIndex = start + idx + 1;
            const imageSrc = imageErrors[item.id]
              ? "/download/Development.jpg"
              : item.imageUrl;
            const isExternal = imageSrc?.startsWith("http");

            return (
              <article
                key={item.id || idx}
                onClick={() => setActiveModalCert(item)}
                className="gsap-cert-track group cursor-pointer flex flex-col will-change-transform"
              >
                <div className="gsap-cert-frame relative w-full aspect-[4/3] overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border)] mb-5">
                  <div className="gsap-cert-parallax relative w-full h-full scale-[1.14] will-change-transform">
                    <Image
                      src={imageSrc}
                      alt={item.title}
                      fill
                      unoptimized={isExternal}
                      onError={() =>
                        setImageErrors((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="object-cover grayscale-[35%] group-hover:grayscale-0 group-hover:scale-[1.03] transition-all duration-700 ease-out"
                    />
                  </div>
                </div>

                <div className="gsap-cert-copy">
                  <div className="flex items-baseline justify-between gap-2 text-[11px] font-mono text-[var(--muted)] mb-2">
                    <span className="tabular-nums">{String(globalIndex).padStart(2, "0")}</span>
                    <span className="inline-flex items-center gap-1.5">
                      <span aria-hidden="true" className="text-[var(--fg)]">
                        ✓
                      </span>
                      <span>{item.date || "Verified"}</span>
                    </span>
                  </div>

                  <h3 className="font-display text-[25px] leading-[1.12] tracking-[-0.02em] text-[var(--fg)] group-hover:italic transition-all line-clamp-2">
                    {item.title}
                  </h3>

                  <p className="text-[13px] text-[var(--muted)] mt-2 line-clamp-1">
                    {item.issuer}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        {/* Bottom Controls: Page Counter + Dual 52px Circular Arrows */}
        {totalPages > 1 && (
          <div className="mt-14 pt-6 border-t border-[var(--border)] flex items-center justify-between">
            <span className="text-[13px] text-[var(--muted)] tabular-nums">
              Page {String(page + 1).padStart(2, "0")} of{" "}
              {String(totalPages).padStart(2, "0")}
            </span>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={prevPage}
                aria-label="Previous certificates"
                className="w-[52px] h-[52px] rounded-full border border-[var(--fg)] text-[var(--fg)] flex items-center justify-center text-base hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] transition-colors cursor-pointer"
              >
                ←
              </button>
              <button
                type="button"
                onClick={nextPage}
                aria-label="Next certificates"
                className="w-[52px] h-[52px] rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] border border-[var(--inverse-bg)] flex items-center justify-center text-base hover:opacity-85 transition-opacity cursor-pointer"
              >
                →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Portaled Minimalist Lightbox Modal */}
      {activeModalCert &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeModalCert.title}
            onClick={() => setActiveModalCert(null)}
            className="fixed inset-0 z-[9995] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          >
            <div
              data-lenis-prevent
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[780px] max-h-[90dvh] overflow-y-auto overscroll-contain bg-[var(--bg)] text-[var(--fg)] border border-[var(--border)] p-5 sm:p-8 rounded-[20px] shadow-2xl flex flex-col gap-5"
            >
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border)]">
                <div className="min-w-0">
                  <h3 className="font-display text-[24px] sm:text-[34px] leading-[1.08] tracking-[-0.02em] break-words">
                    {activeModalCert.title}
                  </h3>
                  <p className="text-[13px] text-[var(--muted)] mt-1">
                    {activeModalCert.issuer} · {activeModalCert.date}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModalCert(null)}
                  aria-label="Close modal"
                  className="w-11 h-11 rounded-full border border-[var(--border-strong)] flex items-center justify-center text-sm hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] transition-colors shrink-0 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="relative w-full aspect-[4/3] bg-[var(--bg-elevated)] border border-[var(--border)] overflow-hidden">
                <Image
                  src={
                    imageErrors[activeModalCert.id]
                      ? "/download/Development.jpg"
                      : activeModalCert.imageUrl
                  }
                  alt={activeModalCert.title}
                  fill
                  unoptimized={activeModalCert.imageUrl?.startsWith("http")}
                  className="object-contain"
                />
              </div>

              {toSafeExternalUrl(activeModalCert.repoUrl) && (
                <div className="flex justify-end">
                  <a
                    href={toSafeExternalUrl(activeModalCert.repoUrl)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center text-[13px] text-[var(--fg)] underline underline-offset-4 hover:opacity-70 transition-opacity"
                  >
                    Open original file on GitHub ↗
                  </a>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
