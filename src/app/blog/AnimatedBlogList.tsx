"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { toSafeImageUrl } from "@/lib/urlSafety";
import Pagination from "@/components/ui/Pagination";

const PER_PAGE = 6;

export default function AnimatedBlogList({ posts }: { posts: any[] }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        p.title?.toLowerCase().includes(q) ||
        p.excerpt?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q)
    );
  }, [posts, search]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PER_PAGE;
  const visiblePosts = filteredPosts.slice(startIdx, startIdx + PER_PAGE);

  if (posts.length === 0) {
    return (
      <div className="text-[var(--muted)] py-12 border-t border-[var(--border)] font-mono text-[12px] tracking-[0.12em] uppercase">
        No articles published yet.
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {posts.length > 3 && (
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative w-full sm:max-w-xs">
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search articles…"
              aria-label="Search articles"
              className="w-full py-2.5 px-4 rounded-full bg-[var(--bg)]/70 border border-[var(--border)] text-[13px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] transition-colors"
            />
          </div>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)] tabular-nums">
            Showing {visiblePosts.length} of {filteredPosts.length}
          </span>
        </div>
      )}

      {visiblePosts.length === 0 ? (
        <div className="py-16 px-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--card-shadow)] text-center">
          <p className="font-display text-[26px] text-[var(--fg)]">No matching articles</p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setPage(1);
            }}
            className="mt-3 text-[13px] text-[var(--fg)] underline underline-offset-4 cursor-pointer"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visiblePosts.map((post, index) => {
            const safeCover = toSafeImageUrl(post.coverImage);
            return (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: index * 0.05 }}
                className="h-full"
              >
                <Link
                  href={`/blog/${post.slug}`}
                  data-cursor="READ ↗"
                  className="group flex flex-col h-full rounded-2xl border border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--card-shadow)] transition-colors duration-300 p-5 overflow-hidden"
                >
                  <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-[var(--bg-subtle)] border border-[var(--border)] mb-5">
                    {safeCover ? (
                      <Image
                        src={safeCover}
                        alt={post.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        unoptimized={safeCover.startsWith("http")}
                        className="object-cover contrast-[1.03] transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-[var(--subtle)] px-6 text-center">
                        <span className="font-mono text-[10px] uppercase tracking-[0.16em] opacity-65">
                          {post.category || "Article"}
                        </span>
                        <span className="font-display text-3xl text-[var(--fg)]/80 line-clamp-2">
                          {post.title}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col flex-1">
                    <div className="font-mono text-[10px] text-[var(--subtle)] uppercase tracking-[0.16em] mb-2.5 flex items-center justify-between gap-2">
                      <span>
                        {new Date(post.createdAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          timeZone: "UTC",
                        })}
                      </span>
                      {post.category && <span>{post.category}</span>}
                    </div>
                    <h3 className="font-display text-[26px] text-[var(--fg)] leading-[1.1] mb-3 group-hover:italic transition-all">
                      {post.title}
                    </h3>
                    <p className="text-[13px] text-[var(--muted)] leading-[1.7] mb-6 flex-1 line-clamp-3">
                      {post.excerpt}
                    </p>

                    <div className="mt-auto pt-3 border-t border-[var(--border)] flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg)]">
                      <span>Read Article</span>
                      <span
                        aria-hidden="true"
                        className="group-hover:translate-x-1 transition-transform"
                      >
                        ↗
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}

      <Pagination
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filteredPosts.length}
        itemLabel={filteredPosts.length === 1 ? "article" : "articles"}
        onPageChange={(next) => {
          setPage(next);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    </div>
  );
}
