import { fetchGitHubBlogPosts } from "@/lib/github";
import AnimatedBlogList from "./AnimatedBlogList";

export const dynamic = "force-dynamic";

export default async function BlogPage() {
  const posts = await fetchGitHubBlogPosts();

  return (
    <div className="min-h-screen bg-transparent text-[var(--fg)] pt-24 sm:pt-28 pb-20 sm:pb-24 px-5 sm:px-6 md:px-12">
      <div className="max-w-[1440px] mx-auto">
        <div className="relative flex items-center justify-between pb-4 mb-10 sm:mb-12 editorial-kicker text-[var(--muted)]">
          <span>Devlogs &amp; Writing</span>
          <span>{posts.length} Published</span>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 inset-x-0 editorial-rule-double"
          />
        </div>

        <header className="mb-10 sm:mb-14 max-w-[720px]">
          <h1 className="font-display text-[36px] sm:text-[60px] md:text-[72px] leading-[0.98] sm:leading-[0.95] tracking-[-0.02em] text-[var(--fg)] break-words">
            Field notes, architecture &amp;{" "}
            <span className="italic text-[var(--muted)]">build logs.</span>
          </h1>
        </header>

        {posts.length === 0 ? (
          <div className="py-20 px-8 border border-[var(--border)] bg-[var(--bg-elevated)] text-center">
            <h2 className="font-display text-3xl text-[var(--fg)] mb-3">
              No articles published yet
            </h2>
            <p className="text-[14px] text-[var(--muted)] max-w-md mx-auto leading-relaxed">
              Technical case studies and build breakdowns are being drafted. Check back soon.
            </p>
          </div>
        ) : (
          <AnimatedBlogList posts={posts} />
        )}
      </div>
    </div>
  );
}
