import { fetchGitHubBlogPost, fetchGitHubBlogPosts } from "@/lib/github";
import { sanitizeBlogHtml } from "@/lib/sanitize";
import { toSafeImageUrl } from "@/lib/urlSafety";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

export const revalidate = 120;
export const dynamicParams = true;

export async function generateStaticParams() {
  const posts = await fetchGitHubBlogPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

function estimateReadingMinutes(html: string): number {
  const plain = html
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z0-9#]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const words = plain ? plain.split(" ").length : 0;
  return Math.max(1, Math.round(words / 220));
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await fetchGitHubBlogPost(slug);

  if (!post || !post.published) {
    notFound();
  }

  const safeCoverImage = toSafeImageUrl(post.coverImage);
  const safeContentHtml = sanitizeBlogHtml(post.content);
  const readMinutes = estimateReadingMinutes(safeContentHtml);

  return (
    <div className="min-h-screen bg-transparent text-[var(--fg)] pt-24 sm:pt-28 pb-20 sm:pb-28 px-5 sm:px-6 md:px-12 relative">
      {/* Editorial Running Folio Bar */}
      <div className="max-w-[900px] mx-auto mb-10 sm:mb-12 relative pb-3 flex items-center justify-between gap-4 editorial-kicker">
        <Link
          href="/blog"
          className="min-h-[44px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors inline-flex items-center gap-2"
        >
          <span>←</span>
          <span>All Articles</span>
        </Link>
        <div className="flex items-center gap-2.5 text-[var(--subtle)]">
          {post.category && <span className="hidden sm:inline">{post.category}</span>}
          {post.category && <span className="hidden sm:inline opacity-40">·</span>}
          <span>
            {new Date(post.createdAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
              timeZone: "UTC",
            })}
          </span>
          <span className="opacity-40">·</span>
          <span>{readMinutes} min read</span>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 editorial-rule-double"
        />
      </div>

      <article className="max-w-[900px] mx-auto">
        <header className="mb-10 sm:mb-14">
          {post.category && (
            <p className="editorial-kicker text-[var(--subtle)] mb-3.5 sm:hidden">
              {post.category}
            </p>
          )}
          <h1 className="font-display text-[34px] sm:text-[56px] md:text-[68px] text-[var(--fg)] leading-[1.03] sm:leading-[0.98] tracking-[-0.025em] mb-6 break-words">
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="font-display text-[19px] sm:text-[23px] leading-[1.46] text-[var(--muted)] max-w-[720px]">
              {post.excerpt}
            </p>
          )}
        </header>

        {safeCoverImage && (
          <figure className="mb-14 sm:mb-16">
            <div className="w-full relative aspect-[16/9] rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--card-shadow)] overflow-hidden">
              <Image
                src={safeCoverImage}
                alt={post.title}
                fill
                sizes="(max-width: 900px) 100vw, 900px"
                unoptimized={safeCoverImage.startsWith("http")}
                className="object-cover"
                priority
              />
            </div>
            <figcaption className="mt-3 flex items-center justify-between gap-4 editorial-kicker text-[10px] text-[var(--subtle)]">
              <span>Fig. 01 — {post.title}</span>
              <span>By Z Andrie</span>
            </figcaption>
          </figure>
        )}

        <div className="max-w-[680px]">
          <div
            className="blog-content editorial-article-body font-sans text-[var(--fg)] leading-[1.88] text-[16px] sm:text-[17px]"
            dangerouslySetInnerHTML={{ __html: safeContentHtml }}
          />

          {/* Editorial End-Mark & Navigation Footer */}
          <footer className="mt-16 pt-6 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
            <span className="editorial-kicker text-[var(--subtle)]">
              ■ End of Dispatch · Z Andrie
            </span>
            <Link
              href="/blog"
              className="editorial-kicker text-[var(--fg)] hover:opacity-65 transition-opacity inline-flex items-center gap-1.5"
            >
              <span>← Back to Devlogs</span>
            </Link>
          </footer>
        </div>
      </article>

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .blog-content {
          word-wrap: break-word;
          overflow-wrap: break-word;
        }
        .blog-content,
        .blog-content p,
        .blog-content li {
          color: var(--fg);
          max-width: 100%;
        }
        .blog-content h1, .blog-content h2, .blog-content h3 {
          font-family: var(--font-editorial), "Times New Roman", Times, Georgia, serif;
          font-optical-sizing: auto;
          color: var(--fg);
          margin-top: 2.3em;
          margin-bottom: 0.75em;
          line-height: 1.08;
          letter-spacing: -0.02em;
          font-weight: 400;
        }
        .blog-content h1 { font-size: 2.35em; }
        .blog-content h2 { font-size: 1.9em; }
        .blog-content h3 { font-size: 1.45em; font-style: italic; }
        .blog-content p { margin-bottom: 1.55em; }
        .blog-content a {
          color: var(--fg);
          text-decoration: underline;
          text-underline-offset: 4px;
          text-decoration-color: var(--border-strong);
        }
        .blog-content pre,
        .blog-content table {
          max-width: 100%;
          overflow-x: auto;
          display: block;
        }
        .blog-content ul, .blog-content ol {
          margin-bottom: 1.6em;
          padding-left: 1.4em;
        }
        .blog-content ul { list-style-type: disc; }
        .blog-content ol { list-style-type: decimal; }
        .blog-content li { margin-bottom: 0.55em; }
        .blog-content blockquote {
          border-top: 1px solid var(--border-strong);
          border-bottom: 1px solid var(--border);
          padding: 1.4em 0;
          margin: 2.4em 0;
          font-family: var(--font-editorial), "Times New Roman", Times, Georgia, serif;
          font-size: 1.32em;
          line-height: 1.42;
          font-style: italic;
          color: var(--fg);
        }
        .blog-content blockquote p:last-child {
          margin-bottom: 0;
        }
        .blog-content img {
          max-width: 100%;
          height: auto;
          margin: 2.5em auto;
          border-radius: 14px;
          border: 1px solid var(--border);
        }
        .blog-content .ql-align-left {
          text-align: left;
        }
        .blog-content .ql-align-center {
          text-align: center;
        }
        .blog-content .ql-align-right {
          text-align: right;
        }
        .blog-content .ql-align-justify {
          text-align: justify;
          text-justify: inter-word;
          hyphens: auto;
        }
        .blog-content .ql-indent-1 { padding-left: 2em; }
        .blog-content .ql-indent-2 { padding-left: 4em; }
        .blog-content .ql-indent-3 { padding-left: 6em; }
        .blog-content .ql-indent-4 { padding-left: 8em; }
      `,
        }}
      />
    </div>
  );
}
