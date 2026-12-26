"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { scrollToTarget } from "@/lib/smoothScroll";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export interface PortfolioItem {
  id: string;
  title: string;
  category?: string;
  subtitle: string;
  imageUrl?: string;
  projectUrl?: string;
  githubUrl?: string;
  stars?: number;
  language?: string;
  topics?: string[];
  order?: number;
}

const DEFAULT_FALLBACK_PROJECTS: PortfolioItem[] = [
  {
    id: "q1-proj-1",
    title: "GSAP Interactive Showcase",
    category: "React / GSAP",
    subtitle:
      "A modern React web portfolio featuring custom GSAP timeline entrance animations, hover transforms, and interactive motion.",
    imageUrl: "/download/Landing page.jpg",
    projectUrl: "https://z-andrie.vercel.app",
    githubUrl: "https://github.com/ZAndrie/z-andrie",
    language: "React",
    topics: ["React", "GSAP", "Tailwind CSS"],
  },
  {
    id: "q1-proj-2",
    title: "ScrollTrigger Product Experience",
    category: "React / GSAP",
    subtitle:
      "Interactive showcase utilizing GSAP ScrollTrigger for pinned sequences, scrubbed transitions, and responsive typography.",
    imageUrl: "/download/Webdesign.jpg",
    projectUrl: "https://z-andrie.vercel.app/works",
    githubUrl: "https://github.com/ZAndrie",
    language: "React",
    topics: ["React", "GSAP ScrollTrigger", "CSS Modules"],
  },
  {
    id: "q1-proj-3",
    title: "Interactive Dashboard",
    category: "Next.js / TypeScript",
    subtitle:
      "Data visualization interface with responsive charts, structured telemetry feeds, and real-time state updates.",
    imageUrl: "/download/Development.jpg",
    projectUrl: "https://github.com/ZAndrie",
    githubUrl: "https://github.com/ZAndrie",
    language: "TypeScript",
    topics: ["Next.js", "TypeScript", "Tailwind"],
  },
  {
    id: "gh-fallback-1",
    title: "Library Booking System",
    category: "PHP / Blade",
    subtitle:
      "Full-stack reservation and booking system built with Blade and PHP, featuring role-based authentication and catalog indexing.",
    imageUrl: "/download/AndroidApp.jpg",
    projectUrl: "https://github.com/ZAndrie/Library-BookingSystem",
    githubUrl: "https://github.com/ZAndrie/Library-BookingSystem",
    language: "Blade",
    topics: ["PHP", "Blade", "MySQL", "Bootstrap"],
  },
  {
    id: "gh-fallback-2",
    title: "Laptop Borrowing System",
    category: "JavaScript",
    subtitle:
      "Hardware asset inventory management and reservation platform designed for university laboratory operations.",
    imageUrl: "/download/Apps.jpg",
    projectUrl: "https://github.com/ZAndrie/Laptop-Borrowing-System",
    githubUrl: "https://github.com/ZAndrie/Laptop-Borrowing-System",
    language: "JavaScript",
    topics: ["JavaScript", "Node.js", "Express", "MongoDB"],
  },
  {
    id: "gh-fallback-3",
    title: "VaxCare Healthcare",
    category: "TypeScript",
    subtitle:
      "Public health clinic immunization tracking and patient scheduling system with clear verification workflows.",
    imageUrl: "/download/Cloud.jpg",
    projectUrl: "https://github.com/ZAndrie/VaxCare",
    githubUrl: "https://github.com/ZAndrie/VaxCare",
    language: "TypeScript",
    topics: ["TypeScript", "React", "Tailwind", "Supabase"],
  },
  {
    id: "gh-fallback-4",
    title: "Emblemize AI",
    category: "Python / AI",
    subtitle:
      "Generative brand identity and logo synthesis experiment powered by latent diffusion pipelines.",
    imageUrl: "/download/LogoDesign.jpg",
    projectUrl: "https://github.com/ZAndrie/EmblemizeAI",
    githubUrl: "https://github.com/ZAndrie/EmblemizeAI",
    language: "Python",
    topics: ["Python", "PyTorch", "FastAPI", "Next.js"],
  },
];

// Editorial Serif Rolling Odometer Digit (0..9)
function OdometerDigit({ value }: { value: number }) {
  return (
    <div className="h-[56px] sm:h-[68px] md:h-[78px] overflow-hidden leading-none select-none inline-block">
      <div
        className="transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col items-center"
        style={{ transform: `translateY(-${value * 10}%)` }}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <span
            key={n}
            className="h-[56px] sm:h-[68px] md:h-[78px] flex items-center justify-center font-display text-[56px] sm:text-[68px] md:text-[78px] text-[var(--fg)] tabular-nums"
          >
            {n}
          </span>
        ))}
      </div>
    </div>
  );
}

function Odometer({ current }: { current: number }) {
  const tens = Math.floor(current / 10);
  const ones = current % 10;
  return (
    <div className="inline-flex items-center">
      <OdometerDigit value={tens} />
      <OdometerDigit value={ones} />
    </div>
  );
}

export default function Portfolio({ projects = [] }: { projects?: PortfolioItem[] }) {
  const items: PortfolioItem[] =
    projects && projects.length > 0 ? projects : DEFAULT_FALLBACK_PROJECTS;
  const total = items.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});

  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const directoryListRef = useRef<HTMLUListElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(0);

  const activeProject = items[activeIndex] || items[0];
  const scrollDistance = Math.max(1, total - 1) * 540;

  const goToProject = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(total - 1, index));
      activeIndexRef.current = clamped;
      setActiveIndex(clamped);

      const trig = triggerRef.current;
      if (trig) {
        const start = trig.start;
        const end = trig.end;
        const targetProgress = clamped / Math.max(1, total - 1);
        const targetScroll = start + targetProgress * (end - start);
        scrollToTarget(targetScroll, { duration: 0.75 });
      }
    },
    [total]
  );

  useGSAP(
    () => {
      const container = containerRef.current;
      if (!container) return;

      const trig = ScrollTrigger.create({
        trigger: container,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${Math.max(0.03, p)})`;
          }
          const idx = Math.min(total - 1, Math.floor(p * total));
          if (idx !== activeIndexRef.current) {
            activeIndexRef.current = idx;
            setActiveIndex(idx);
          }
        },
      });

      triggerRef.current = trig;
      ScrollTrigger.refresh();

      return () => {
        trig.kill();
        triggerRef.current = null;
      };
    },
    { scope: containerRef, dependencies: [total] }
  );

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  // Keyboard navigation while section is pinned
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const isActive = rect.top <= 120 && rect.bottom >= 120;
      if (!isActive) return;

      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        const current = activeIndexRef.current;
        if (current < total - 1) {
          e.preventDefault();
          goToProject(current + 1);
        }
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        const current = activeIndexRef.current;
        if (current > 0) {
          e.preventDefault();
          goToProject(current - 1);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [total, goToProject]);

  // Keep active entry visible inside directory list
  const isInitialMount = useRef(true);
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    const container = directoryListRef.current;
    if (!container) return;
    const activeEl = container.children[activeIndex] as HTMLElement | undefined;
    if (activeEl) {
      const elTop = activeEl.offsetTop;
      const elHeight = activeEl.offsetHeight;
      const cTop = container.scrollTop;
      const cHeight = container.clientHeight;
      if (elTop < cTop) {
        container.scrollTop = elTop;
      } else if (elTop + elHeight > cTop + cHeight) {
        container.scrollTop = elTop + elHeight - cHeight;
      }
    }
  }, [activeIndex]);

  // Touch swipe for mobile
  const touchStartX = useRef(0);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    if (diff < -50) {
      goToProject(activeIndex + 1);
    } else if (diff > 50) {
      goToProject(activeIndex - 1);
    }
  };

  const currentDisplayNumber = activeIndex + 1;
  const hasImage = Boolean(activeProject.imageUrl) && !imgErrorMap[activeProject.id];
  const isGitHubOg = Boolean(activeProject.imageUrl?.includes("opengraph.githubassets.com"));
  const techTags =
    activeProject.topics && activeProject.topics.length > 0
      ? activeProject.topics.slice(0, 4)
      : [activeProject.language || "TypeScript", "Next.js", "Tailwind"].filter(Boolean);

  return (
    <section
      id="works"
      ref={containerRef}
      style={{
        height: `calc(100vh + ${scrollDistance}px)`,
      }}
      className="relative w-full text-[var(--fg)] border-t border-[var(--border)] select-none"
    >
      {/* Sticky Editorial Showcase Stage */}
      <div
        ref={stageRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between pt-[76px] md:pt-[86px] pb-6 px-6 md:px-12 bg-[var(--bg)]/92 z-20 will-change-transform"
      >
        {/* Top Index Header */}
        <div className="w-full max-w-[1440px] mx-auto pb-3 border-b border-[var(--border)] flex items-center justify-between gap-4 font-mono text-[10px] sm:text-[11px] tracking-[0.16em] uppercase text-[var(--muted)]">
          <span className="flex items-center gap-2.5">
            <span className="text-[var(--accent)]">02</span>
            <span>/</span>
            <span className="text-[var(--fg)]">Selected Works</span>
          </span>

          <div className="flex items-center gap-4">
            <span className="hidden md:inline text-[var(--subtle)]">
              Scroll or use ↑ / ↓ keys
            </span>
            <span className="tabular-nums text-[var(--fg)]">
              {String(currentDisplayNumber).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
          </div>
        </div>

        {/* Main 3-Column Editorial Stage */}
        <div className="w-full max-w-[1440px] mx-auto flex-1 grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-center min-h-0 py-4">
          {/* Left Column: Rolling Odometer + Project Narrative */}
          <div className="md:col-span-4 flex flex-col justify-between h-full py-1 max-w-[460px]">
            {/* Odometer & Hairline Stepper Controls */}
            <div className="flex items-end justify-between gap-4">
              <div className="flex items-baseline gap-2.5">
                <Odometer current={currentDisplayNumber} />
                <span className="font-mono text-[12px] text-[var(--subtle)] tabular-nums">
                  / {String(total).padStart(2, "0")}
                </span>
              </div>

              <div className="inline-flex items-center border border-[var(--border-strong)] divide-x divide-[var(--border-strong)]">
                <button
                  type="button"
                  onClick={() => goToProject(activeIndex - 1)}
                  disabled={activeIndex === 0}
                  aria-label="Previous project"
                  className="w-8 h-8 flex items-center justify-center font-mono text-xs text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] disabled:opacity-25 disabled:pointer-events-none transition-colors cursor-pointer"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => goToProject(activeIndex + 1)}
                  disabled={activeIndex === total - 1}
                  aria-label="Next project"
                  className="w-8 h-8 flex items-center justify-center font-mono text-xs text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] disabled:opacity-25 disabled:pointer-events-none transition-colors cursor-pointer"
                >
                  ↓
                </button>
              </div>
            </div>

            {/* Project Title, Summary, & Stack */}
            <div className="my-auto py-3">
              <span className="block font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--accent)] mb-2">
                {activeProject.category || activeProject.language || "Web Application"}
              </span>

              <h2
                key={`title-${activeProject.id}`}
                className="font-display text-[36px] sm:text-[46px] lg:text-[54px] leading-[0.96] tracking-[-0.02em] text-[var(--fg)]"
              >
                {activeProject.title}
              </h2>

              <p
                key={`desc-${activeProject.id}`}
                className="text-[13px] sm:text-[14px] text-[var(--muted)] leading-[1.7] mt-4 line-clamp-3 sm:line-clamp-4"
              >
                {activeProject.subtitle}
              </p>

              {/* Understated Monospace Stack List */}
              <div className="mt-5 pt-4 border-t border-[var(--border)] flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[10px] tracking-[0.12em] uppercase text-[var(--subtle)]">
                {techTags.map((tag, i) => (
                  <span key={tag} className="inline-flex items-center gap-2.5">
                    {i > 0 && <span aria-hidden="true">·</span>}
                    <span className="text-[var(--muted)]">{tag}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Direct Project Links */}
            <div className="flex items-center gap-6 pt-2">
              {activeProject.projectUrl && (
                <a
                  href={activeProject.projectUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--fg)] hover:text-[var(--accent)] border-b border-[var(--fg)] hover:border-[var(--accent)] pb-0.5 transition-colors"
                >
                  <span>Visit Project</span>
                  <span aria-hidden="true">↗</span>
                </a>
              )}

              {activeProject.githubUrl && (
                <a
                  href={activeProject.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--muted)] hover:text-[var(--fg)] border-b border-transparent hover:border-[var(--muted)] pb-0.5 transition-colors"
                >
                  <span>Source</span>
                  <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </div>

          {/* Center Column: Clean Monochrome Gallery Frame */}
          <div className="md:col-span-5 flex flex-col justify-center">
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5 sm:p-3">
              {/* Top Meta Bar */}
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border)] font-mono text-[9px] tracking-[0.16em] uppercase text-[var(--subtle)]">
                <span>
                  {String(currentDisplayNumber).padStart(2, "0")} /{" "}
                  {String(total).padStart(2, "0")}
                </span>
                <span>{activeProject.language || "Web"}</span>
              </div>

              {/* Project Image Viewport */}
              <a
                href={activeProject.projectUrl || activeProject.githubUrl || "#works"}
                target={activeProject.projectUrl || activeProject.githubUrl ? "_blank" : undefined}
                rel="noreferrer"
                data-cursor="view"
                className="relative block w-full aspect-[16/10] bg-[var(--bg-subtle)] overflow-hidden group"
              >
                {hasImage ? (
                  <Image
                    key={`img-${activeProject.id}`}
                    src={activeProject.imageUrl || "/download/Webdesign.jpg"}
                    alt={activeProject.title}
                    fill
                    unoptimized={Boolean(activeProject.imageUrl?.startsWith("http"))}
                    sizes="(max-width: 768px) 100vw, 560px"
                    className={`${
                      isGitHubOg ? "object-contain bg-white p-2" : "object-cover"
                    } grayscale-[20%] contrast-[1.04] transition-all duration-700 ease-out group-hover:grayscale-0 group-hover:scale-[1.02]`}
                    onError={() =>
                      setImgErrorMap((prev) => ({ ...prev, [activeProject.id]: true }))
                    }
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                    <span className="font-display text-[32px] sm:text-[40px] text-[var(--fg)] leading-tight">
                      {activeProject.title}
                    </span>
                    <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--muted)] mt-2">
                      {activeProject.category || "Selected Build"}
                    </span>
                  </div>
                )}
              </a>

              {/* Caption Footer */}
              <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-[var(--border)] font-mono text-[9px] tracking-[0.14em] uppercase text-[var(--muted)]">
                <span className="truncate pr-3">{activeProject.title}</span>
                <span className="shrink-0 text-[var(--subtle)]">
                  {activeProject.projectUrl ? "VIEW ↗" : "REPO ↗"}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Hairline Numbered Directory */}
          <div className="md:col-span-3 hidden md:flex flex-col justify-between h-full py-1 pl-6 border-l border-[var(--border)]">
            <div className="min-h-0 flex flex-col">
              <div className="flex items-center justify-between mb-3 font-mono text-[10px] tracking-[0.18em] uppercase">
                <span className="text-[var(--subtle)]">Index</span>
                <a
                  href="https://github.com/ZAndrie"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                >
                  GitHub ↗
                </a>
              </div>

              <ul
                ref={directoryListRef}
                className="flex flex-col divide-y divide-[var(--border)] max-h-[58vh] overflow-y-auto scrollbar-none border-t border-b border-[var(--border)]"
              >
                {items.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => goToProject(idx)}
                        className={`w-full text-left py-2.5 pl-3 pr-2 transition-colors duration-200 flex items-baseline gap-2.5 cursor-pointer border-l-2 ${
                          isActive
                            ? "border-[var(--accent)] text-[var(--fg)] bg-[var(--bg-elevated)]/70"
                            : "border-transparent text-[var(--muted)] hover:text-[var(--fg)]"
                        }`}
                      >
                        <span
                          className={`font-mono text-[10px] tabular-nums shrink-0 ${
                            isActive ? "text-[var(--accent)]" : "text-[var(--subtle)]"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="text-[12px] truncate font-normal">{item.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="pt-3 pr-20 font-mono text-[10px] tracking-[0.14em] uppercase text-[var(--subtle)]">
              {total} Projects Indexed
            </div>
          </div>
        </div>

        {/* Bottom Hairline Scrub Track */}
        <div className="w-full max-w-[1440px] mx-auto pt-2">
          <div className="w-full h-[1px] bg-[var(--border)] relative overflow-hidden">
            <div
              ref={progressBarRef}
              className="absolute inset-0 bg-[var(--accent)] will-change-transform origin-left"
              style={{ transform: "scaleX(0.03)" }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
