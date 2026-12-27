"use client";

import { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export default function BlogSection({ posts = [] }: { posts?: any[] }) {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".gsap-blog-rule",
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.95,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 90%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-blog-head",
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 90%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".gsap-blog-item",
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            stagger: 0.1,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 88%",
              once: true,
            },
          }
        );
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="blog"
      className="pt-24 pb-16 sm:py-24 md:py-36 px-5 sm:px-6 md:px-14 bg-transparent text-[var(--fg)] relative z-10"
    >
      <div className="max-w-[1160px] mx-auto">
        <div className="relative pb-3 flex items-center justify-between text-[13px] text-[var(--muted)]">
          <span className="gsap-blog-head">Notes &amp; devlogs</span>
          <Link
            href="/blog"
            className="gsap-blog-head min-h-[44px] inline-flex items-center hover:text-[var(--fg)] transition-colors"
          >
            All articles ↗
          </Link>
          <div
            aria-hidden="true"
            className="gsap-blog-rule pointer-events-none absolute bottom-0 inset-x-0 h-px bg-[var(--border)] origin-left"
          />
        </div>

        {posts.length === 0 ? (
          <div className="gsap-blog-item py-14 flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b border-[var(--border)]">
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
                className="gsap-blog-item group py-8 flex flex-col md:flex-row md:items-baseline justify-between gap-3 md:gap-8 transition-opacity hover:opacity-75"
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
