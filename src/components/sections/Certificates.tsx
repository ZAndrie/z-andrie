"use client";

import { useState, useEffect, useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { X, ArrowUpRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { certificatesData, Certificate } from "@/data/certificates";
import Pagination from "@/components/ui/Pagination";
import ScrubHeading from "@/components/ui/ScrubHeading";
import { anchorSectionOnPageChange, getLenis } from "@/lib/smoothScroll";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
const PER_PAGE = 3;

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
      onClick={onSelect}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="group relative border border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--bg-elevated)] flex flex-col cursor-pointer transition-[transform,border-color] duration-300 ease-out will-change-transform"
    >
      {/* Subtle Cursor-Following Radial Sheen */}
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
}: {
  certificates?: Certificate[];
}) {
  const items = certificates && certificates.length > 0 ? certificates : certificatesData;
  const totalPages = Math.max(1, Math.ceil(items.length / PER_PAGE));

  const sectionRef = useRef<HTMLElement>(null);
  const hasPaginatedRef = useRef(false);
  const [page, setPage] = useState(0);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [activeModalCert, setActiveModalCert] = useState<Certificate | null>(null);

  useIsomorphicLayoutEffect(() => {
    if (!hasPaginatedRef.current) return;
    anchorSectionOnPageChange(sectionRef.current, "certificates");
  }, [page]);

  useEffect(() => {
    if (!hasPaginatedRef.current) return;
    const timer = window.setTimeout(() => {
      getLenis()?.resize();
      ScrollTrigger.refresh();
    }, 220);
    return () => window.clearTimeout(timer);
  }, [page]);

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
              text="CREDENTIALS"
              className="text-[clamp(2rem,4.4vw,3.75rem)]"
            />
          </div>
          <span className="editorial-kicker text-[var(--muted)]">
            {String(items.length).padStart(2, "0")} Verified · Click to inspect
          </span>
        </div>

        {/* 3-Column 3D Tilt Credential Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7">
          {visibleCerts.map((item, idx) => {
            const globalIndex = start + idx + 1;
            const imageSrc = imageErrors[item.id]
              ? "/download/Development.jpg"
              : item.imageUrl;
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
          currentPage={page + 1}
          totalPages={totalPages}
          totalItems={items.length}
          itemLabel={items.length === 1 ? "record" : "records"}
          onPageChange={(nextPage) => {
            hasPaginatedRef.current = true;
            setPage(nextPage - 1);
          }}
        />
      </div>

      {/* Dark-Locked Architectural Lightbox Modal */}
      {activeModalCert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeModalCert.title}
          onClick={() => setActiveModalCert(null)}
          className="fixed inset-0 z-[9999] bg-black/85 flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[820px] max-h-[90dvh] overflow-y-auto bg-[#0e0e0e] text-[#f2f2f0] border border-white/15 p-5 sm:p-8 shadow-2xl flex flex-col gap-5"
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

            <div className="relative w-full aspect-[4/3] bg-[#141414] border border-white/10 overflow-hidden">
              <Image
                src={
                  imageErrors[activeModalCert.id]
                    ? "/download/Development.jpg"
                    : activeModalCert.imageUrl
                }
                alt={activeModalCert.title}
                fill
                unoptimized={activeModalCert.imageUrl?.startsWith("http")}
                className="object-contain p-2"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
