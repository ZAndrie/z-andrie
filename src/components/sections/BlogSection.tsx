"use client";

import Link from "next/link";

export default function BlogSection({ posts = [] }: { posts?: any[] }) {
  return (
    <section
      id="blog"
      className="pt-24 pb-16 sm:py-24 md:py-36 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10"
    >
      <div className="max-w-[1160px] mx-auto">
        <div className="pb-3 border-b border-[var(--border)] flex items-center justify-between text-[13px] text-[var(--muted)]">
          <span>Notes &amp; devlogs</span>
          <Link
            href="/blog"
            className="min-h-[44px] inline-flex items-center hover:text-[var(--fg)] transition-colors"
          >
            All articles ↗
          </Link>
        </div>

        {posts.length === 0 ? (
          <div className="py-14 flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b border-[var(--border)]">
            <p className="font-display text-[30px] sm:text-[36px] leading-tight text-[var(--fg)]">
              Dispatches coming soon.
            </p>
            <p className="text-[14px] text-[var(--muted)] max-w-[420px]">
              Notes on web architecture, typography, and engineering build logs are currently
              being drafted.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
            {posts.slice(0, 3).map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="group py-8 flex flex-col md:flex-row md:items-baseline justify-between gap-3 md:gap-8 transition-opacity hover:opacity-75"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-[30px] sm:text-[38px] leading-[1.08] tracking-[-0.025em] text-[var(--fg)] group-hover:italic">
                    {post.title}
                  </h3>
                  {post.excerpt && (
                    <p className="text-[14px] text-[var(--muted)] mt-2 line-clamp-2 max-w-[680px]">
                      {post.excerpt}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-6 shrink-0 text-[13px] text-[var(--muted)]">
                  <span>
                    {new Date(post.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  <span className="text-[var(--fg)]">Read ↗</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
