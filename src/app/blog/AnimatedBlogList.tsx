"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";

export default function AnimatedBlogList({ posts }: { posts: any[] }) {
  if (posts.length === 0) {
    return (
      <div className="text-[var(--muted)] py-12 border-t border-[var(--border)] font-mono text-[12px] tracking-[0.12em] uppercase">
        No articles published yet.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[var(--border)]">
      {posts.map((post, index) => (
        <motion.div
          key={post.id}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.45, delay: index * 0.08 }}
          className="h-full border-r border-b border-[var(--border)]"
        >
          <Link
            href={`/blog/${post.slug}`}
            className="group flex flex-col h-full bg-[var(--bg)]/60 hover:bg-[var(--bg-elevated)] transition-colors duration-300 p-5"
          >
            <div className="relative w-full aspect-[16/10] overflow-hidden bg-[var(--bg-subtle)] border border-[var(--border)] mb-5">
              {post.coverImage ? (
                <Image
                  src={post.coverImage}
                  alt={post.title}
                  fill
                  unoptimized={post.coverImage.startsWith("http")}
                  className="object-cover contrast-[1.03] transition-transform duration-700 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-[var(--subtle)] font-display text-4xl">
                  {post.title.charAt(0)}
                </div>
              )}
            </div>

            <div className="flex flex-col flex-1">
              <div className="font-mono text-[10px] text-[var(--subtle)] uppercase tracking-[0.16em] mb-2.5">
                {new Date(post.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </div>
              <h3 className="font-display text-[26px] text-[var(--fg)] leading-[1.1] mb-3 group-hover:text-[var(--accent)] transition-colors">
                {post.title}
              </h3>
              <p className="text-[13px] text-[var(--muted)] leading-[1.7] mb-6 flex-1 line-clamp-3">
                {post.excerpt}
              </p>

              <div className="mt-auto pt-3 border-t border-[var(--border)] flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                <span>Read Article</span>
                <span aria-hidden="true">↗</span>
              </div>
            </div>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}
