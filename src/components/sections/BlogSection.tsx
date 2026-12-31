"use client";

import { useRef, useState, useEffect, useLayoutEffect } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Pagination from "@/components/ui/Pagination";
import ScrubHeading from "@/components/ui/ScrubHeading";
import { anchorSectionOnPageChange, getLenis } from "@/lib/smoothScroll";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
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

  return (
    <section
      ref={sectionRef}
      id="blog"
      className="py-20 sm:py-28 md:py-32 px-5 sm:px-8 md:px-14 bg-transparent text-[var(--fg)] border-b border-[var(--border)] relative z-10 overflow-x-clip"
    >
      <div className="max-w-[1280px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12 sm:mb-16">
          <div>
            <p className="editorial-kicker text-[var(--muted)] mb-2">08 · Notes &amp; Writing</p>
            <ScrubHeading text="DEVLOGS" className="text-[clamp(2rem,4.4vw,3.75rem)]" />
          </div>

          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full border border-[var(--border-strong)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--fg)] transition-colors self-start sm:self-auto"
          >
            <span>All articles</span>
            <ArrowUpRight size={13} />
          </Link>
        </div>

        {posts.length === 0 ? (
          <div className="border-t border-b border-[var(--border)] py-14 flex flex-col sm:flex-row sm:items-baseline justify-between gap-4">
            <p className="font-display text-[26px] sm:text-[32px] font-semibold text-[var(--fg)]">
              Dispatches coming soon.
            </p>
            <p className="text-[14px] text-[var(--muted)] max-w-[420px]">
              Notes on web architecture, interface systems, and engineering build logs are currently
              being drafted.
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
              {visiblePosts.map((post, idx) => {
                const globalNum = String(startIdx + idx + 1).padStart(2, "0");
                return (
                  <Link
                    key={post.id || post.slug}
                    href={`/blog/${post.slug}`}
                    data-cursor="READ ↗"
                    className="group py-7 sm:py-8 flex flex-col md:flex-row md:items-baseline justify-between gap-4 md:gap-8 hover:bg-[var(--surface)] rounded-2xl -mx-4 px-4 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--subtle)] mb-2 flex items-center gap-2.5">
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
                      <h3 className="font-display text-[24px] sm:text-[32px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--fg)] group-hover:opacity-75 transition-opacity">
                        {post.title}
                      </h3>
                      {post.excerpt && (
                        <p className="text-[14px] text-[var(--muted)] mt-2 leading-[1.68] line-clamp-2 max-w-[680px]">
                          {post.excerpt}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-6 shrink-0 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                      <span suppressHydrationWarning>
                        {new Date(post.createdAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          timeZone: "UTC",
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[var(--fg)] group-hover:translate-x-0.5 transition-transform">
                        <span>Read</span>
                        <ArrowUpRight size={13} />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>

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
          </>
        )}
      </div>
    </section>
  );
}
