import { fetchGitHubBlogPost } from "@/lib/github";
import { sanitizeBlogHtml } from "@/lib/sanitize";
import { toSafeImageUrl } from "@/lib/urlSafety";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

export const revalidate = 120;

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

  return (
    <div className="min-h-screen bg-transparent text-[var(--fg)] pt-24 sm:pt-28 pb-20 sm:pb-28 px-5 sm:px-6 md:px-12 relative">
      <div className="max-w-[900px] mx-auto mb-8 sm:mb-10 pb-3 border-b border-[var(--border)] flex items-center justify-between gap-4 font-mono text-[11px] tracking-[0.16em] uppercase">
        <Link
          href="/blog"
          className="min-h-[44px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors inline-flex items-center gap-2"
        >
          <span>←</span>
          <span>All Articles</span>
        </Link>
        <div className="flex items-center gap-3 text-[var(--subtle)]">
          {post.category && <span className="hidden sm:inline">{post.category}</span>}
          {post.category && <span className="hidden sm:inline opacity-40">·</span>}
          <span>
            {new Date(post.createdAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </span>
        </div>
      </div>

      <article className="max-w-[900px] mx-auto">
        <header className="mb-10 sm:mb-12">
          <h1 className="font-display text-[32px] sm:text-[56px] md:text-[68px] text-[var(--fg)] leading-[1.02] sm:leading-[0.98] tracking-[-0.02em] mb-5 sm:mb-6 break-words">
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="text-[var(--muted)] text-[16px] sm:text-[19px] leading-relaxed max-w-[680px]">
              {post.excerpt}
            </p>
          )}
        </header>

        {safeCoverImage && (
          <div className="w-full relative aspect-[16/9] mb-14 border border-[var(--border)] bg-[var(--bg-elevated)] overflow-hidden">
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
        )}

        <div className="max-w-[720px]">
          <div
            className="blog-content font-sans text-[var(--fg)] leading-[1.85] text-[16px] sm:text-[17px]"
            dangerouslySetInnerHTML={{ __html: safeContentHtml }}
          />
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
          font-family: "Times New Roman", Times, Georgia, serif;
          color: var(--fg);
          margin-top: 2.2em;
          margin-bottom: 0.8em;
          line-height: 1.08;
          font-weight: 400;
        }
        .blog-content h1 { font-size: 2.4em; }
        .blog-content h2 { font-size: 1.9em; }
        .blog-content h3 { font-size: 1.45em; }
        .blog-content p { margin-bottom: 1.6em; }
        .blog-content a {
          color: var(--fg);
          text-decoration: underline;
          text-underline-offset: 4px;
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
        .blog-content li { margin-bottom: 0.6em; }
        .blog-content blockquote {
          border-left: 2px solid var(--border-strong);
          padding-left: 1.4em;
          margin: 2em 0;
          font-style: italic;
          color: var(--muted);
        }
        .blog-content img {
          max-width: 100%;
          height: auto;
          margin: 2.5em auto;
          border: 1px solid var(--border);
        }
      `,
        }}
      />
    </div>
  );
}
