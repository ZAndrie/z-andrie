"use client";

import { useState, useEffect, useRef } from "react";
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
  const items =
    certificates && certificates.length > 0 ? certificates : certificatesData;
  const totalPages = Math.max(1, Math.ceil(items.length / PER_PAGE));

  const sectionRef = useRef<HTMLElement>(null);
  const [page, setPage] = useState(0);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [activeModalCert, setActiveModalCert] = useState<Certificate | null>(null);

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
    { scope: sectionRef, dependencies: [page] }
  );

  useEffect(() => {
    if (!activeModalCert) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveModalCert(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeModalCert]);

  const start = page * PER_PAGE;
  const visibleCerts = items.slice(start, start + PER_PAGE);

  const prevPage = () => setPage((p) => (p === 0 ? totalPages - 1 : p - 1));
  const nextPage = () => setPage((p) => (p === totalPages - 1 ? 0 : p + 1));

  return (
    <section
      ref={sectionRef}
      id="certificates"
      className="pt-24 pb-16 sm:py-24 md:py-36 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10 overflow-x-clip"
    >
      <div className="max-w-[1160px] mx-auto">
        {/* Quiet Micro-Label + Animated Hairline */}
        <div className="relative pb-3 mb-10 sm:mb-14 flex items-center justify-between text-[13px] text-[var(--muted)]">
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

        {/* Clean Unboxed 3-Column Gallery Grid */}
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
                <div className="gsap-cert-frame relative w-full aspect-[4/3] overflow-hidden bg-[var(--bg-elevated)] mb-5">
                  <div className="gsap-cert-parallax relative w-full h-full scale-[1.14] will-change-transform">
                    <Image
                      src={imageSrc}
                      alt={item.title}
                      fill
                      unoptimized={isExternal}
                      onError={() =>
                        setImageErrors((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="object-cover grayscale-[20%] group-hover:grayscale-0 group-hover:scale-[1.03] transition-all duration-700 ease-out"
                    />
                  </div>
                </div>

                <div className="gsap-cert-copy">
                  <div className="flex items-baseline justify-between gap-2 text-[12px] text-[var(--muted)] mb-2">
                    <span>{String(globalIndex).padStart(2, "0")}</span>
                    <span>{item.date || "Verified"}</span>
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

      {/* Minimalist Lightbox Modal */}
      {activeModalCert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeModalCert.title}
          onClick={() => setActiveModalCert(null)}
          className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[780px] max-h-[90dvh] overflow-y-auto bg-[var(--bg)] text-[var(--fg)] p-5 sm:p-8 rounded-[20px] shadow-2xl flex flex-col gap-5"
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

            <div className="relative w-full aspect-[4/3] bg-[var(--bg-elevated)] overflow-hidden">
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
        </div>
      )}
    </section>
  );
}
