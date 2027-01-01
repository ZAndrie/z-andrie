"use client";

import { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { X, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { certificatesData, Certificate } from "@/data/certificates";
import Pagination from "@/components/ui/Pagination";
import ScrubHeading from "@/components/ui/ScrubHeading";
import { anchorSectionOnPageChange, getLenis, scrollToTarget } from "@/lib/smoothScroll";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
const ARCHIVE_PER_PAGE = 6;

function TiltCertCard({
  item,
  indexLabel,
  imageSrc,
  isExternal,
  onImageError,
  onSelect,
}: {
  item: Certificate;
  indexLabel: string;
  imageSrc: string;
  isExternal: boolean;
  onImageError: () => void;
  onSelect: () => void;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.MouseEvent<HTMLElement>) => {
    const card = cardRef.current;
    if (!card || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 7;
    const ry = (px - 0.5) * 9;

    card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(
      2
    )}deg) translateY(-2px)`;
    if (sheenRef.current) {
      sheenRef.current.style.opacity = "1";
      sheenRef.current.style.background = `radial-gradient(circle 220px at ${(px * 100).toFixed(
        1
      )}% ${(py * 100).toFixed(1)}%, rgba(255,255,255,0.12), transparent 72%)`;
    }
  };

  const handleLeave = () => {
    if (cardRef.current) {
      cardRef.current.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
    }
    if (sheenRef.current) {
      sheenRef.current.style.opacity = "0";
    }
  };

  return (
    <article
      ref={cardRef}
      data-cursor="INSPECT ↗"
      onClick={onSelect}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="group relative rounded-2xl border border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--card-shadow)] flex flex-col overflow-hidden cursor-pointer transition-[transform,border-color] duration-300 ease-out will-change-transform"
    >
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300"
      />

      <div className="relative w-full aspect-[4/3] overflow-hidden bg-[var(--bg-subtle)] border-b border-[var(--border)]">
        <Image
          src={imageSrc}
          alt={item.title}
          fill
          unoptimized={isExternal}
          onError={onImageError}
          className="object-cover grayscale-[18%] group-hover:grayscale-0 group-hover:scale-[1.03] transition-all duration-500 ease-out"
        />
      </div>

      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div>
          <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--subtle)] mb-2">
            <span>{indexLabel}</span>
            <span>{item.date || "Verified"}</span>
          </div>

          <h3 className="font-display text-[20px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--fg)] line-clamp-2">
            {item.title}
          </h3>
        </div>

        <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2 text-[12px] text-[var(--muted)]">
          <span className="truncate">{item.issuer}</span>
          <ArrowUpRight
            size={14}
            className="shrink-0 text-[var(--fg)]/70 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
          />
        </div>
      </div>
    </article>
  );
}

export default function Certificates({
  certificates = [],
  showAllByDefault = false,
}: {
  certificates?: Certificate[];
  showAllByDefault?: boolean;
}) {
  const items = certificates && certificates.length > 0 ? certificates : certificatesData;
  const count = items.length;
  const totalPages = Math.max(1, Math.ceil(count / ARCHIVE_PER_PAGE));

  const sectionRef = useRef<HTMLElement>(null);
  const desktopRunwayRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const mobileTrackRef = useRef<HTMLDivElement>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const [page, setPage] = useState(0);
  const hasPaginatedRef = useRef(false);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [activeModalCert, setActiveModalCert] = useState<Certificate | null>(null);

  const safeIndex = Math.max(0, Math.min(count - 1, activeIndex));
  const activeCert = items[safeIndex] || items[0];

  // Pause Lenis scroll while Lightbox modal is open and support Escape + ArrowLeft/ArrowRight cycling
  useEffect(() => {
    if (!activeModalCert) return;
    getLenis()?.stop();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setActiveModalCert(null);
        return;
      }
      if (count <= 1) return;
      const curIdx = items.findIndex((c) => c.id === activeModalCert.id);
      const baseIdx = curIdx >= 0 ? curIdx : 0;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setActiveModalCert(items[(baseIdx + 1) % count]);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setActiveModalCert(items[(baseIdx - 1 + count) % count]);
      } else if (e.key === "Home") {
        e.preventDefault();
        setActiveModalCert(items[0]);
      } else if (e.key === "End") {
        e.preventDefault();
        setActiveModalCert(items[count - 1]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      getLenis()?.start();
    };
  }, [activeModalCert, items, count]);

  // Desktop 1:1 scroll-driven 3D coverflow carousel engine (zero React re-renders per scroll pixel)
  useEffect(() => {
    if (showAllByDefault || typeof window === "undefined" || count <= 1) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId: number | null = null;

    const applyCarouselFrame = () => {
      rafId = null;
      const runway = desktopRunwayRef.current;
      if (!runway) return;
      if (window.innerWidth < 1024) return;

      const rect = runway.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      const floatIdx = progress * (count - 1);

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(
          1 / count,
          (floatIdx + 1) / count
        ).toFixed(4)})`;
      }

      for (let i = 0; i < count; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        const delta = i - floatIdx;
        const abs = Math.abs(delta);

        if (abs > 2.65) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          el.style.visibility = "hidden";
          continue;
        }

        el.style.visibility = "visible";
        const txPct = delta * 74;
        const tz = reducedMotion ? 0 : -abs * 115;
        const rotY = reducedMotion ? 0 : Math.max(-24, Math.min(24, -delta * 14));
        const scale = Math.max(0.7, 1 - abs * 0.13);
        // Keep the foreground plate 100% solid opaque (zero ghost bleed-through),
        // tapering opacity gently as plates recede toward the side wings.
        const opacity = abs <= 0.55 ? 1 : Math.max(0, 1 - (abs - 0.55) * 0.54);

        el.style.transform = `translate3d(${txPct.toFixed(2)}%, 0px, ${tz.toFixed(
          1
        )}px) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(Math.round(50 - abs * 10));
        el.style.pointerEvents = abs < 1.8 ? "auto" : "none";
      }

      const nearest = Math.max(0, Math.min(count - 1, Math.round(floatIdx)));
      if (nearest !== activeIndexRef.current) {
        activeIndexRef.current = nearest;
        setActiveIndex(nearest);
      }
    };

    const scheduleFrame = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(applyCarouselFrame);
      }
    };

    applyCarouselFrame();
    window.addEventListener("scroll", scheduleFrame, { passive: true });
    window.addEventListener("resize", scheduleFrame, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleFrame);
      window.removeEventListener("resize", scheduleFrame);
    };
  }, [showAllByDefault, count]);

  // Smoothly scroll desktop runway (or mobile swipe track) when clicking a thumbnail or peeking plate
  const scrollToCertIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(count - 1, idx));

      if (typeof window !== "undefined" && window.innerWidth >= 1024 && desktopRunwayRef.current) {
        const runway = desktopRunwayRef.current;
        const rect = runway.getBoundingClientRect();
        const runwayTop = rect.top + window.scrollY;
        const scrollable = Math.max(1, rect.height - window.innerHeight);
        const targetY =
          count <= 1 ? runwayTop : runwayTop + (clamped / (count - 1)) * scrollable;
        scrollToTarget(Math.round(targetY), { duration: 0.48 });
        return;
      }

      const track = mobileTrackRef.current;
      if (track) {
        const slide = track.children[clamped] as HTMLElement | undefined;
        if (slide) {
          const targetLeft = slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2;
          track.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
        }
      }
      activeIndexRef.current = clamped;
      setActiveIndex(clamped);
    },
    [count]
  );

  // Mobile horizontal swipe listener syncing active plate metadata & dot indicator
  const handleMobileTrackScroll = useCallback(() => {
    const track = mobileTrackRef.current;
    if (!track || count <= 1) return;
    const center = track.scrollLeft + track.clientWidth / 2;
    let bestIdx = activeIndexRef.current;
    let bestDist = Infinity;

    for (let i = 0; i < track.children.length; i++) {
      const child = track.children[i] as HTMLElement;
      const childCenter = child.offsetLeft + child.offsetWidth / 2;
      const dist = Math.abs(childCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }

    if (bestIdx !== activeIndexRef.current) {
      activeIndexRef.current = bestIdx;
      setActiveIndex(bestIdx);
    }
  }, [count]);

  // Keyboard navigation (`ArrowLeft` / `ArrowRight` / `Home` / `End`) when #certificates carousel is active
  useEffect(() => {
    if (showAllByDefault || typeof window === "undefined" || count <= 1 || activeModalCert) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest("input, textarea, select, [contenteditable='true'], [role='dialog'], [role='grid'], nav[aria-label='Primary Navigation'], nav[aria-label='Pagination']")
      ) {
        return;
      }

      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const inView =
        rect.top <= window.innerHeight * 0.35 && rect.bottom >= window.innerHeight * 0.55;
      const isFocusedInside = Boolean(target && section.contains(target));
      if (!inView && !isFocusedInside) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        scrollToCertIndex(activeIndexRef.current + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        scrollToCertIndex(activeIndexRef.current - 1);
      } else if (isFocusedInside && e.key === "Home") {
        e.preventDefault();
        scrollToCertIndex(0);
      } else if (isFocusedInside && e.key === "End") {
        e.preventDefault();
        scrollToCertIndex(count - 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showAllByDefault, count, activeModalCert, scrollToCertIndex]);

  useIsomorphicLayoutEffect(() => {
    if (!showAllByDefault || !hasPaginatedRef.current) return;
    anchorSectionOnPageChange(sectionRef.current, "certificates");
  }, [page, showAllByDefault]);

  useEffect(() => {
    if (!showAllByDefault || !hasPaginatedRef.current) return;
    const timer = window.setTimeout(() => {
      getLenis()?.resize();
      ScrollTrigger.refresh();
    }, 220);
    return () => window.clearTimeout(timer);
  }, [page, showAllByDefault]);

  const getCertImage = (item: Certificate) =>
    imageErrors[item.id] ? "/download/Development.jpg" : item.imageUrl;

  const renderLightboxModal = () =>
    activeModalCert && typeof document !== "undefined"
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeModalCert.title}
            onClick={() => setActiveModalCert(null)}
            className="fixed inset-0 z-[10010] bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[820px] max-h-[90dvh] overflow-y-auto rounded-[22px] bg-[#0e0e0e] text-[#f2f2f0] border border-white/15 p-5 sm:p-8 shadow-2xl flex flex-col gap-5"
            >
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8c8c88] mb-1.5">
                    Verified Credential · {activeModalCert.date}
                  </p>
                  <h3 className="font-display text-[22px] sm:text-[30px] font-semibold leading-[1.12] tracking-[-0.02em] break-words">
                    {activeModalCert.title}
                  </h3>
                  <p className="text-[13px] text-[#8c8c88] mt-1">{activeModalCert.issuer}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModalCert(null)}
                  aria-label="Close modal"
                  className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center text-[#f2f2f0] hover:bg-[#f2f2f0] hover:text-[#0a0a0a] transition-colors shrink-0 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="relative w-full aspect-[4/3] rounded-xl bg-[#141414] border border-white/10 overflow-hidden">
                <Image
                  src={getCertImage(activeModalCert)}
                  alt={activeModalCert.title}
                  fill
                  unoptimized={Boolean(activeModalCert.imageUrl?.startsWith("http"))}
                  className="object-contain p-2"
                />
              </div>

              {count > 1 && (() => {
                const modalIdx = Math.max(0, items.findIndex((c) => c.id === activeModalCert.id));
                return (
                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8c8c88]">
                    <span className="tabular-nums">
                      Plate {String(modalIdx + 1).padStart(2, "0")} / {String(count).padStart(2, "0")} · ← / → keys
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveModalCert(items[(modalIdx - 1 + count) % count])}
                        aria-label="Previous certificate"
                        className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-[#f2f2f0] hover:bg-[#f2f2f0] hover:text-[#0a0a0a] transition-colors cursor-pointer"
                      >
                        <ChevronLeft size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveModalCert(items[(modalIdx + 1) % count])}
                        aria-label="Next certificate"
                        className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-[#f2f2f0] hover:bg-[#f2f2f0] hover:text-[#0a0a0a] transition-colors cursor-pointer"
                      >
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>,
          document.body
        )
      : null;

  // ── STANDALONE ARCHIVE MODE (`/certificates`) ──
  if (showAllByDefault) {
    const safePage = Math.min(page, totalPages - 1);
    const start = safePage * ARCHIVE_PER_PAGE;
    const visibleCerts = items.slice(start, start + ARCHIVE_PER_PAGE);

    return (
      <section
        ref={sectionRef}
        id="certificates"
        className="py-20 sm:py-28 md:py-32 px-5 sm:px-8 md:px-14 bg-transparent text-[var(--fg)] border-b border-[var(--border)] relative z-10 overflow-x-clip"
      >
        <div className="max-w-[1280px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12 sm:mb-16">
            <div>
              <p className="editorial-kicker text-[var(--muted)] mb-2">06 · Proof &amp; Honors</p>
              <ScrubHeading
                as="h1"
                text="CREDENTIALS"
                className="text-[clamp(2rem,4.4vw,3.75rem)]"
              />
            </div>
            <span className="editorial-kicker text-[var(--muted)]">
              {String(count).padStart(2, "0")} Verified · Click to inspect
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7">
            {visibleCerts.map((item, idx) => {
              const globalIndex = start + idx + 1;
              const imageSrc = getCertImage(item);
              const isExternal = Boolean(imageSrc?.startsWith("http"));

              return (
                <TiltCertCard
                  key={item.id || idx}
                  item={item}
                  indexLabel={`Plate ${String(globalIndex).padStart(2, "0")}`}
                  imageSrc={imageSrc}
                  isExternal={isExternal}
                  onImageError={() =>
                    setImageErrors((prev) => ({ ...prev, [item.id]: true }))
                  }
                  onSelect={() => setActiveModalCert(item)}
                />
              );
            })}
          </div>

          <Pagination
            currentPage={safePage + 1}
            totalPages={totalPages}
            totalItems={count}
            itemLabel={count === 1 ? "record" : "records"}
            onPageChange={(nextPage) => {
              hasPaginatedRef.current = true;
              setPage(nextPage - 1);
            }}
          />
        </div>

        {renderLightboxModal()}
      </section>
    );
  }

  // ── HOMEPAGE SCROLL-DRIVEN 3D COVERFLOW CAROUSEL (`#certificates`) ──
  const desktopRunwayVh = 100 + Math.max(0, count - 1) * 42;

  return (
    <section
      ref={sectionRef}
      id="certificates"
      className="bg-transparent text-[var(--fg)] border-b border-[var(--border)] relative z-10 overflow-x-clip"
    >
      {/* ── DESKTOP (`>= 1024px`): STICKY FULL-WIDTH 3D COVERFLOW CAROUSEL ── */}
      <div
        ref={desktopRunwayRef}
        className="hidden lg:block relative w-full"
        style={{ height: `${desktopRunwayVh}vh` }}
      >
        <div className="sticky top-0 h-[100svh] w-full flex flex-col justify-between gap-3 pl-20 pr-12 xl:px-16 pt-20 xl:pt-24 pb-6 xl:pb-8 overflow-hidden">
          {/* Top Header */}
          <div className="w-full max-w-[1280px] mx-auto shrink-0 flex items-end justify-between gap-6">
            <div>
              <p className="editorial-kicker text-[var(--muted)] mb-1">06 · Proof &amp; Honors</p>
              <ScrubHeading
                text="CREDENTIALS"
                className="text-[clamp(1.8rem,3.2vw,3.15rem)]"
              />
            </div>

            <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
              Scroll to glide ·{" "}
              <strong className="text-[var(--fg)] font-medium tabular-nums">
                {String(safeIndex + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
              </strong>{" "}
              · Click center to inspect
            </span>
          </div>

          {/* Center Full-Width 3D Coverflow Stage */}
          <div className="w-full max-w-[1280px] mx-auto flex-1 min-h-0 justify-center flex flex-col gap-5">
            <div
              aria-label="Scroll-driven credentials carousel. Use Left and Right arrow keys to browse, Enter to inspect."
              role="region"
              aria-roledescription="carousel"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && activeCert) {
                  e.preventDefault();
                  setActiveModalCert(activeCert);
                }
              }}
              className="relative w-full h-[min(46vh,390px)] flex items-center justify-center overflow-hidden rounded-2xl"
              style={{
                perspective: "1500px",
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)",
                maskImage:
                  "linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)",
              }}
            >
              {items.map((item, idx) => {
                const isActive = idx === safeIndex;
                const imageSrc = getCertImage(item);
                const isExternal = Boolean(imageSrc?.startsWith("http"));

                return (
                  <div
                    key={item.id || idx}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    data-cursor={isActive ? "INSPECT ↗" : "FOCUS"}
                    onClick={() => {
                      if (!isActive) {
                        scrollToCertIndex(idx);
                      } else {
                        setActiveModalCert(item);
                      }
                    }}
                    style={{
                      width: "min(46%, 470px, 56vh)",
                      opacity: idx === 0 ? 1 : idx === 1 ? 0.76 : idx === 2 ? 0.22 : 0,
                      transform:
                        idx === 0
                          ? "translate3d(0%, 0px, 0px) rotateY(0deg) scale(1)"
                          : idx === 1
                          ? "translate3d(74%, 0px, -115px) rotateY(-14deg) scale(0.87)"
                          : "translate3d(148%, 0px, -230px) rotateY(-24deg) scale(0.74)",
                      zIndex: idx === 0 ? 50 : idx === 1 ? 40 : idx === 2 ? 30 : 10,
                    }}
                    className={`group absolute aspect-[4/3] rounded-2xl border bg-[var(--surface)] overflow-hidden will-change-[transform,opacity] cursor-pointer ${
                      isActive
                        ? "border-[var(--border-strong)] shadow-[0_22px_50px_rgba(0,0,0,0.42)]"
                        : "border-[var(--border)]"
                    }`}
                  >
                    <Image
                      src={imageSrc}
                      alt={item.title}
                      fill
                      unoptimized={isExternal}
                      onError={() =>
                        setImageErrors((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className={`object-cover transition-all duration-500 ease-out ${
                        isActive
                          ? "grayscale-0 group-hover:scale-[1.02]"
                          : "grayscale-[35%] group-hover:grayscale-0"
                      }`}
                    />
                  </div>
                );
              })}
            </div>

            {/* Active Plate Metadata & Inspect Action Bar */}
            {activeCert && (
              <div className="w-full max-w-[920px] mx-auto pt-4 border-t border-[var(--border)] flex items-center justify-between gap-6">
                <div key={activeCert.id} className="min-w-0 flex-1">
                  <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--muted)] mb-1">
                    <span className="tabular-nums text-[var(--fg)]">
                      Plate {String(safeIndex + 1).padStart(2, "0")}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeCert.date || "Verified"}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{activeCert.issuer}</span>
                  </div>

                  <h3 className="font-display text-[clamp(1.25rem,2vw,1.65rem)] font-semibold leading-[1.16] tracking-[-0.02em] text-[var(--fg)] truncate">
                    {activeCert.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveModalCert(activeCert)}
                  className="btn-studio-ghost py-2.5 px-4 text-[11px] shrink-0 cursor-pointer"
                >
                  <span>Inspect plate</span>
                  <ArrowUpRight size={13} />
                </button>
              </div>
            )}
          </div>

          {/* Bottom Hairline Progress Track + Clickable Micro-Thumbnails */}
          <div className="w-full max-w-[1280px] mx-auto flex flex-col gap-3">
            <div className="w-full h-[2px] rounded-full bg-[var(--border)] overflow-hidden">
              <div
                ref={progressBarRef}
                className="h-full w-full bg-[var(--fg)] origin-left will-change-transform"
                style={{ transform: `scaleX(${(1 / Math.max(1, count)).toFixed(4)})` }}
              />
            </div>

            {count > 1 && (
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                  {items.map((item, idx) => {
                    const isCurrent = idx === safeIndex;
                    const imageSrc = getCertImage(item);
                    const isExternal = Boolean(imageSrc?.startsWith("http"));

                    return (
                      <button
                        key={item.id || idx}
                        type="button"
                        onClick={() => scrollToCertIndex(idx)}
                        aria-label={`Jump to ${item.title}`}
                        title={item.title}
                        className={`relative shrink-0 w-[56px] aspect-[4/3] rounded-lg overflow-hidden border transition-all duration-200 cursor-pointer ${
                          isCurrent
                            ? "border-[var(--fg)] opacity-100"
                            : "border-[var(--border)] opacity-40 hover:opacity-80"
                        }`}
                      >
                        <Image
                          src={imageSrc}
                          alt={item.title}
                          fill
                          unoptimized={isExternal}
                          className="object-cover"
                        />
                      </button>
                    );
                  })}
                </div>

                <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--subtle)] shrink-0 mr-14 2xl:mr-0">
                  Scroll or ← / → to glide
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── MOBILE & TABLET (`< 1024px`): NATIVE SWIPE-SCROLL SNAP CAROUSEL ── */}
      <div className="lg:hidden py-20 sm:py-24 px-5 sm:px-8">
        <div className="max-w-[780px] mx-auto flex flex-col gap-7">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="editorial-kicker text-[var(--muted)] mb-2">06 · Proof &amp; Honors</p>
              <ScrubHeading
                text="CREDENTIALS"
                className="text-[clamp(2rem,8vw,3rem)]"
              />
            </div>
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
              Swipe to explore · {String(safeIndex + 1).padStart(2, "0")} /{" "}
              {String(count).padStart(2, "0")}
            </span>
          </div>

          <div
            ref={mobileTrackRef}
            onScroll={handleMobileTrackScroll}
            className="flex overflow-x-auto snap-x snap-mandatory gap-4 no-scrollbar -mx-5 px-5 sm:-mx-8 sm:px-8"
          >
            {items.map((item, idx) => {
              const imageSrc = getCertImage(item);
              const isExternal = Boolean(imageSrc?.startsWith("http"));

              return (
                <article
                  key={item.id || idx}
                  onClick={() => setActiveModalCert(item)}
                  className="snap-center shrink-0 w-[86%] sm:w-[74%] rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--card-shadow)] flex flex-col overflow-hidden cursor-pointer"
                >
                  <div className="relative w-full aspect-[4/3] bg-[var(--bg-subtle)] border-b border-[var(--border)] overflow-hidden">
                    <Image
                      src={imageSrc}
                      alt={item.title}
                      fill
                      unoptimized={isExternal}
                      onError={() =>
                        setImageErrors((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="object-cover"
                    />
                  </div>
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--subtle)] mb-1">
                        Plate {String(idx + 1).padStart(2, "0")} · {item.date || "Verified"}
                      </p>
                      <h3 className="font-display text-[17px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--fg)] truncate">
                        {item.title}
                      </h3>
                      <p className="text-[12px] text-[var(--muted)] mt-0.5 truncate">
                        {item.issuer}
                      </p>
                    </div>
                    <ArrowUpRight size={15} className="shrink-0 text-[var(--fg)]/75" />
                  </div>
                </article>
              );
            })}
          </div>

          {count > 1 && (
            <div className="flex items-center justify-center gap-2">
              {items.map((item, idx) => (
                <button
                  key={item.id || idx}
                  type="button"
                  onClick={() => scrollToCertIndex(idx)}
                  aria-label={`Show ${item.title}`}
                  className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                    idx === safeIndex ? "w-7 bg-[var(--fg)]" : "w-1.5 bg-[var(--border-strong)]"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {renderLightboxModal()}
    </section>
  );
}
