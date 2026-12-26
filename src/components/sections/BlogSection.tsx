"use client";

import Link from "next/link";
import AnimatedBlogList from "@/app/blog/AnimatedBlogList";

export default function BlogSection({ posts = [] }: { posts?: any[] }) {
  return (
    <section
      id="blog"
      className="py-24 md:py-32 px-6 md:px-12 bg-[var(--bg)]/85 text-[var(--fg)] border-t border-[var(--border)] relative z-10"
    >
      <div className="max-w-[1440px] mx-auto">
        {/* Index Rule */}
        <div className="flex items-center justify-between pb-5 mb-12 border-b border-[var(--border)] font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--muted)]">
          <span className="flex items-center gap-2.5">
            <span className="text-[var(--accent)]">06</span>
            <span>/</span>
            <span className="text-[var(--fg)]">Devlogs</span>
          </span>
          <span className="hidden sm:inline">Writing &amp; Breakdowns</span>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-12 gap-6">
          <h2 className="font-display text-[38px] sm:text-[50px] md:text-[60px] leading-[0.98] tracking-[-0.02em] text-[var(--fg)]">
            Notes &amp; <span className="italic text-[var(--muted)]">devlogs.</span>
          </h2>

          <Link
            href="/blog"
            className="editorial-pill px-5 py-2 rounded-full font-mono text-[10px] tracking-[0.16em] uppercase inline-flex items-center gap-2"
          >
            <span>All Articles</span>
            <span aria-hidden="true">↗</span>
          </Link>
        </div>

        {posts.length === 0 ? (
          <div className="py-16 px-8 border border-[var(--border)] bg-[var(--bg-elevated)]/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="font-display text-[26px] text-[var(--fg)] leading-tight">
                Dispatches coming soon.
              </p>
              <p className="text-[14px] text-[var(--muted)] mt-1.5 max-w-[520px]">
                Notes on web architecture, interface craft, and project build logs are being
                drafted and published here.
              </p>
            </div>
            <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--subtle)] shrink-0">
              Archive Empty
            </span>
          </div>
        ) : (
          <AnimatedBlogList posts={posts.slice(0, 3)} />
        )}
      </div>
    </section>
  );
}
