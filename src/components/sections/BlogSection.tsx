"use client";

import { useRef, useState, useEffect, useLayoutEffect } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Pagination from "@/components/ui/Pagination";
import { anchorSectionOnPageChange, getLenis } from "@/lib/smoothScroll";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const POSTS_PER_PAGE = 3;

export default function BlogSection({ posts = [] }: { posts?: any[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [page, setPage] = useState(1);
  const hasPaginatedRef = useRef(false);

  const totalPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * POSTS_PER_PAGE;
  const visiblePosts = posts.slice(startIdx, startIdx + POSTS_PER_PAGE);

  useIsomorphicLayoutEffect(() => {
    if (!hasPaginatedRef.current) return;
    anchorSectionOnPageChange(sectionRef.current, "blog");
  }, [safePage]);

  useEffect(() => {
    if (!hasPaginatedRef.current) return;
    const timer = window.setTimeout(() => {
      getLenis()?.resize();
      ScrollTrigger.refresh();
    }, 220);
    return () => window.clearTimeout(timer);
  }, [safePage]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-blog-rule",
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
          ".gsap-blog-head",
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

        gsap.utils.toArray<HTMLElement>(".gsap-blog-row").forEach((row) => {
          const title = row.querySelector<HTMLElement>(".gsap-blog-title");
          const meta = row.querySelector<HTMLElement>(".gsap-blog-meta");
          const rule = row.querySelector<HTMLElement>(".gsap-blog-row-rule");

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: row,
              start: "top 98%",
              once: true,
            },
          });

          if (title) {
            tl.fromTo(
              title,
              { clipPath: "inset(0 0 100% 0)", y: 24, opacity: 0.25 },
              {
                clipPath: "inset(0 0 0% 0)",
                y: 0,
                opacity: 1,
                duration: 0.5,
                ease: "power3.out",
                clearProps: "transform,opacity,clipPath",
              },
              0
            );
          }

          if (meta) {
            tl.fromTo(
              meta,
              { opacity: 0, y: 12 },
              {
                opacity: 1,
                y: 0,
                duration: 0.45,
                ease: "power3.out",
                clearProps: "transform,opacity",
              },
              0.05
            );
          }

          if (rule) {
            tl.fromTo(
              rule,
              { scaleX: 0 },
              {
                scaleX: 1,
                duration: 0.55,
                ease: "power3.out",
                clearProps: "transform",
              },
              0.03
            );
          }
        });
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="blog"
      className="pt-24 pb-16 sm:py-24 md:py-36 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10 overflow-x-clip"
    >
      <div className="max-w-[1160px] mx-auto">
        <div className="relative pb-3 flex items-center justify-between gap-4 text-[var(--muted)]">
          <span className="gsap-blog-head editorial-kicker">07 · Notes &amp; Devlogs</span>
          <Link
            href="/blog"
            className="gsap-blog-head editorial-kicker min-h-[44px] inline-flex items-center hover:text-[var(--fg)] transition-colors"
          >
            All articles ↗
          </Link>
          <div
            aria-hidden="true"
            className="gsap-blog-rule pointer-events-none absolute bottom-0 inset-x-0 editorial-rule-double origin-left"
          />
        </div>

        {posts.length === 0 ? (
          <div className="gsap-blog-row relative py-14 flex flex-col sm:flex-row sm:items-baseline justify-between gap-4">
            <p className="gsap-blog-title font-display text-[30px] sm:text-[36px] leading-tight text-[var(--fg)]">
              Dispatches coming soon.
            </p>
            <p className="gsap-blog-meta text-[14px] text-[var(--muted)] max-w-[420px]">
              Notes on web architecture, typography, and engineering build logs are currently
              being drafted.
            </p>
            <div
              aria-hidden="true"
              className="gsap-blog-row-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
            />
          </div>
        ) : (
          <div>
            {visiblePosts.map((post, idx) => {
              const globalNum = String(startIdx + idx + 1).padStart(2, "0");
              return (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="gsap-blog-row relative group py-8 sm:py-9 flex flex-col md:flex-row md:items-baseline justify-between gap-3 md:gap-8 transition-opacity hover:opacity-80"
                >
                  <div className="min-w-0 flex-1">
                    <div className="gsap-blog-meta editorial-kicker text-[10px] text-[var(--subtle)] mb-2 flex items-center gap-2.5">
                      <span>No. {globalNum}</span>
                      {post.category && (
                        <>
                          <span aria-hidden="true" className="opacity-40">
                            ·
                          </span>
                          <span>{post.category}</span>
                        </>
                      )}
                    </div>
                    <h3 className="gsap-blog-title font-display text-[30px] sm:text-[40px] leading-[1.08] tracking-[-0.025em] text-[var(--fg)] group-hover:italic transition-all">
                      {post.title}
                    </h3>
                    {post.excerpt && (
                      <p className="gsap-blog-meta text-[14px] text-[var(--muted)] mt-2.5 leading-[1.68] line-clamp-2 max-w-[680px]">
                        {post.excerpt}
                      </p>
                    )}
                  </div>

                  <div className="gsap-blog-meta flex items-center gap-6 shrink-0 editorial-kicker text-[var(--muted)]">
                    <span>
                      {new Date(post.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        timeZone: "UTC",
                      })}
                    </span>
                    <span className="text-[var(--fg)] inline-block group-hover:translate-x-1 transition-transform duration-300">
                      Read ↗
                    </span>
                  </div>

                  <div
                    aria-hidden="true"
                    className="gsap-blog-row-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
                  />
                </Link>
              );
            })}

            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={posts.length}
              itemLabel={posts.length === 1 ? "article" : "articles"}
              onPageChange={(nextPage) => {
                hasPaginatedRef.current = true;
                setPage(nextPage);
              }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
