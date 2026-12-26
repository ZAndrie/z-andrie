"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { scrollToTarget } from "@/lib/smoothScroll";
import { certificatesData, Certificate } from "@/data/certificates";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export default function Certificates({
  certificates = [],
}: {
  certificates?: Certificate[];
}) {
  const displayCertificates =
    certificates && certificates.length > 0 ? certificates : certificatesData;
  const totalCards = displayCertificates.length + 2; // lead plate + archive plate
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [activeModalCert, setActiveModalCert] = useState<Certificate | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const progressLineRef = useRef<HTMLDivElement>(null);
  const activeCardIndexRef = useRef(0);

  const scrollDistance = Math.max(1, totalCards - 1) * 320;

  const handleImageError = (id: string) => {
    setImageErrors((prev) => ({ ...prev, [id]: true }));
  };

  const goToCard = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(totalCards - 1, index));
      activeCardIndexRef.current = clamped;
      setActiveCardIndex(clamped);

      const trig = triggerRef.current;
      if (trig) {
        const start = trig.start;
        const end = trig.end;
        const targetProgress = clamped / Math.max(1, totalCards - 1);
        const targetScroll = start + targetProgress * (end - start);
        scrollToTarget(targetScroll, { duration: 0.6 });
      }
    },
    [totalCards]
  );

  useGSAP(
    () => {
      const container = containerRef.current;
      const track = trackRef.current;
      if (!container || !track) return;

      const getScrollAmount = () => {
        const parentWidth = track.parentElement?.clientWidth || window.innerWidth;
        return Math.max(0, track.scrollWidth - parentWidth);
      };

      const tween = gsap.to(track, {
        x: () => -getScrollAmount(),
        ease: "none",
        scrollTrigger: {
          trigger: container,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            if (progressLineRef.current) {
              progressLineRef.current.style.transform = `scaleX(${Math.max(0.03, p)})`;
            }
            const idx = Math.min(totalCards - 1, Math.floor(p * totalCards));
            if (idx !== activeCardIndexRef.current) {
              activeCardIndexRef.current = idx;
              setActiveCardIndex(idx);
            }
          },
        },
      });

      triggerRef.current = tween.scrollTrigger ?? null;
      ScrollTrigger.refresh();

      return () => {
        tween.kill();
        triggerRef.current = null;
      };
    },
    { scope: containerRef, dependencies: [totalCards] }
  );

  useEffect(() => {
    activeCardIndexRef.current = activeCardIndex;
  }, [activeCardIndex]);

  // Close modal on Escape
  useEffect(() => {
    if (!activeModalCert) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveModalCert(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeModalCert]);

  // Keyboard navigation while section is active
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeModalCert) return;
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const isActive = rect.top <= 100 && rect.bottom >= 100;
      if (!isActive) return;

      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        const current = activeCardIndexRef.current;
        if (current < totalCards - 1) {
          e.preventDefault();
          goToCard(current + 1);
        }
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        const current = activeCardIndexRef.current;
        if (current > 0) {
          e.preventDefault();
          goToCard(current - 1);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [totalCards, goToCard, activeModalCert]);

  const touchStartX = useRef(0);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    if (diff < -50) {
      goToCard(activeCardIndex + 1);
    } else if (diff > 50) {
      goToCard(activeCardIndex - 1);
    }
  };

  return (
    <section
      ref={containerRef}
      id="certificates"
      style={{
        height: `calc(100vh + ${scrollDistance}px)`,
      }}
      className="relative w-full text-[var(--fg)] border-t border-[var(--border)] select-none"
    >
      {/* Sticky Horizontal Conveyor Viewport */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between pt-[76px] md:pt-[86px] pb-6 px-6 md:px-12 bg-[var(--bg)]/92 z-20 will-change-transform"
      >
        {/* Top Index Header */}
        <div className="w-full max-w-[1440px] mx-auto">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 pb-4 border-b border-[var(--border)]">
            <div>
              <div className="font-mono text-[10px] sm:text-[11px] tracking-[0.16em] uppercase text-[var(--muted)] flex items-center gap-2.5 mb-2">
                <span className="text-[var(--accent)]">05</span>
                <span>/</span>
                <span className="text-[var(--fg)]">Credentials</span>
                <span className="text-[var(--subtle)]">
                  · {displayCertificates.length} Records
                </span>
              </div>
              <h2 className="font-display text-[36px] sm:text-[46px] md:text-[52px] leading-[0.96] tracking-[-0.02em] text-[var(--fg)]">
                Verified <span className="italic text-[var(--muted)]">certifications.</span>
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[var(--border-strong)] divide-x divide-[var(--border-strong)]">
                <button
                  type="button"
                  onClick={() => goToCard(activeCardIndex - 1)}
                  disabled={activeCardIndex === 0}
                  aria-label="Previous certificate"
                  className="w-8 h-8 flex items-center justify-center font-mono text-xs text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] disabled:opacity-25 disabled:pointer-events-none transition-colors cursor-pointer"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => goToCard(activeCardIndex + 1)}
                  disabled={activeCardIndex === totalCards - 1}
                  aria-label="Next certificate"
                  className="w-8 h-8 flex items-center justify-center font-mono text-xs text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] disabled:opacity-25 disabled:pointer-events-none transition-colors cursor-pointer"
                >
                  →
                </button>
              </div>

              <a
                href="https://github.com/ZAndrie/portfolio-contents/tree/main/certificates"
                target="_blank"
                rel="noreferrer"
                className="editorial-pill px-4 py-1.5 rounded-full font-mono text-[10px] tracking-[0.16em] uppercase hidden md:inline-flex items-center gap-1.5"
              >
                <span>Repository</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </div>

        {/* Horizontal Conveyor Track */}
        <div className="w-full max-w-[1440px] mx-auto flex-1 flex items-center min-h-0 overflow-hidden py-4">
          <div ref={trackRef} className="flex items-stretch gap-5 will-change-transform">
            {/* Lead Overview Plate */}
            <div
              onClick={() => goToCard(0)}
              className={`w-[280px] sm:w-[320px] shrink-0 h-[345px] sm:h-[365px] bg-[var(--bg-elevated)] border flex flex-col justify-between p-6 transition-colors duration-300 cursor-pointer ${
                activeCardIndex === 0
                  ? "border-[var(--accent)]"
                  : "border-[var(--border)] hover:border-[var(--border-strong)]"
              }`}
            >
              <div>
                <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--accent)]">
                  Overview
                </span>
                <h3 className="font-display text-[32px] leading-[1.04] text-[var(--fg)] mt-3 mb-3">
                  Technical <span className="italic text-[var(--muted)]">honors</span>
                </h3>
                <p className="text-[13px] text-[var(--muted)] leading-[1.7]">
                  Accreditations across cybersecurity, Cisco network defense, full-stack
                  development, and quality assurance.
                </p>
              </div>
              <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--muted)]">
                <span>Scroll to browse</span>
                <span>→</span>
              </div>
            </div>

            {/* Certificate Exhibition Plates */}
            {displayCertificates.map((item, index) => {
              const cardIdx = index + 1;
              const isActive = activeCardIndex === cardIdx;
              const imageSrc = imageErrors[item.id]
                ? "/download/Development.jpg"
                : item.imageUrl;
              const isExternal = imageSrc?.startsWith("http");

              return (
                <div
                  key={item.id || index}
                  onClick={() => setActiveModalCert(item)}
                  data-cursor="view"
                  className={`w-[290px] sm:w-[330px] shrink-0 h-[345px] sm:h-[365px] bg-[var(--bg-elevated)] border transition-colors duration-300 cursor-pointer flex flex-col justify-between p-4 group ${
                    isActive
                      ? "border-[var(--accent)]"
                      : "border-[var(--border)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[var(--border)] font-mono text-[9px] tracking-[0.16em] uppercase text-[var(--subtle)]">
                      <span>#{String(index + 1).padStart(2, "0")}</span>
                      <span>{item.date || "Verified"}</span>
                    </div>

                    <div className="relative w-full h-[158px] sm:h-[172px] overflow-hidden bg-[var(--bg-subtle)] border border-[var(--border)] mb-3.5">
                      <Image
                        src={imageSrc}
                        alt={item.title}
                        fill
                        unoptimized={isExternal}
                        onError={() => handleImageError(item.id)}
                        className="object-cover contrast-[1.03] group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </div>

                    <h3 className="font-display text-[21px] leading-[1.12] text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors line-clamp-2 mb-1">
                      {item.title}
                    </h3>
                    <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-[var(--muted)] line-clamp-1">
                      {item.issuer}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[var(--border)] flex items-center justify-between font-mono text-[10px] tracking-[0.14em] uppercase">
                    <span className="text-[var(--muted)] group-hover:text-[var(--fg)] transition-colors">
                      Inspect ↗
                    </span>
                    {item.repoUrl && (
                      <a
                        href={item.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-[var(--accent)] hover:underline"
                      >
                        File ↗
                      </a>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Archive End Plate */}
            <div
              onClick={() => goToCard(totalCards - 1)}
              className={`w-[280px] sm:w-[320px] shrink-0 h-[345px] sm:h-[365px] bg-[var(--bg-elevated)] border p-6 flex flex-col justify-between transition-colors duration-300 cursor-pointer ${
                activeCardIndex === totalCards - 1
                  ? "border-[var(--accent)]"
                  : "border-[var(--border)] hover:border-[var(--border-strong)]"
              }`}
            >
              <div>
                <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--subtle)]">
                  Full Archive
                </span>
                <h3 className="font-display text-[32px] leading-[1.04] text-[var(--fg)] mt-3 mb-3">
                  Open source <span className="italic text-[var(--muted)]">records</span>
                </h3>
                <p className="text-[13px] text-[var(--muted)] leading-[1.7]">
                  Every certificate scan and source file is stored publicly in my GitHub
                  contents repository.
                </p>
              </div>

              <div className="pt-4 border-t border-[var(--border)]">
                <a
                  href="https://github.com/ZAndrie/portfolio-contents/tree/main/certificates"
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--fg)] hover:text-[var(--accent)] transition-colors inline-flex items-center gap-2"
                >
                  <span>Open Repository</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Hairline Progress */}
        <div className="w-full max-w-[1440px] mx-auto pt-2">
          <div className="w-full flex items-center justify-between font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--subtle)] mb-2">
            <span>Scroll or swipe to browse</span>
            <span className="tabular-nums text-[var(--muted)]">
              {String(activeCardIndex + 1).padStart(2, "0")} /{" "}
              {String(totalCards).padStart(2, "0")}
            </span>
          </div>
          <div className="w-full h-[1px] bg-[var(--border)] relative overflow-hidden">
            <div
              ref={progressLineRef}
              className="absolute inset-0 bg-[var(--accent)] will-change-transform origin-left"
              style={{ transform: "scaleX(0.03)" }}
            />
          </div>
        </div>
      </div>

      {/* Clean Archival Lightbox Modal */}
      {activeModalCert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeModalCert.title}
          className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          onClick={() => setActiveModalCert(null)}
        >
          <div
            className="relative w-full max-w-[760px] bg-[var(--bg)] border border-[var(--border-strong)] p-5 sm:p-7 flex flex-col gap-5 text-[var(--fg)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start gap-4 pb-4 border-b border-[var(--border)]">
              <div>
                <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--accent)]">
                  Accreditation
                </span>
                <h3 className="font-display text-[26px] sm:text-[32px] leading-[1.06] text-[var(--fg)] mt-1">
                  {activeModalCert.title}
                </h3>
                <p className="font-mono text-[11px] text-[var(--muted)] mt-1">
                  {activeModalCert.issuer} · {activeModalCert.date}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveModalCert(null)}
                aria-label="Close preview"
                className="editorial-pill px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase shrink-0 cursor-pointer"
              >
                Close ✕
              </button>
            </div>

            <div className="relative w-full aspect-[4/3] overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border)]">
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
          </div>
        </div>
      )}
    </section>
  );
}
