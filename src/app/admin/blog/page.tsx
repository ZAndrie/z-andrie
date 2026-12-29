import Link from "next/link";
import { Plus } from "lucide-react";
import { fetchGitHubBlogPosts } from "@/lib/github";
import { requireAdminPage } from "@/lib/adminAuth";
import BlogList from "./BlogList";

export const dynamic = "force-dynamic";

export default async function BlogAdminPage() {
  await requireAdminPage();
  const posts = await fetchGitHubBlogPosts(undefined, true, true);

  return (
    <div className="flex flex-col gap-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[var(--border)]">
        <div>
          <p className="text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] mb-2">
            06 · Devlogs
          </p>
          <h1 className="font-display text-[36px] sm:text-[44px] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
            Devlogs &amp; Writing
          </h1>
          <p className="text-[14px] text-[var(--muted)] leading-[1.7] max-w-2xl mt-2">
            Create, edit, publish, unpublish, or remove articles and engineering notes on your
            portfolio.
          </p>
        </div>

        <Link
          href="/admin/blog/new"
          className="px-5 py-2.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[13px] hover:opacity-85 transition-opacity inline-flex items-center gap-1.5 shrink-0 self-start md:self-auto"
        >
          <Plus size={14} />
          <span>New article</span>
        </Link>
      </div>

      <BlogList initialPosts={posts} />
    </div>
  );
}
