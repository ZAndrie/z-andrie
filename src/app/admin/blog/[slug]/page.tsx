import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { fetchGitHubBlogPost } from "@/lib/github";
import { requireAdminPage } from "@/lib/adminAuth";
import EditPostForm from "./EditPostForm";

export const dynamic = "force-dynamic";

export default async function EditBlogAdminPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await requireAdminPage();
  const { slug } = await params;
  const post = await fetchGitHubBlogPost(slug, undefined, true, true);

  if (!post) {
    return (
      <div className="flex flex-col gap-6 pb-20">
        <Link
          href="/admin/blog"
          className="inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors w-fit"
        >
          <ArrowLeft size={14} />
          <span>Back to Devlogs</span>
        </Link>
        <div className="border border-dashed border-[var(--border-strong)] p-14 flex flex-col items-center text-center gap-3">
          <FileText size={24} strokeWidth={1.5} className="text-[var(--muted)]" />
          <h1 className="font-display text-[28px] text-[var(--fg)]">Article not found</h1>
          <p className="text-[13px] text-[var(--muted)] max-w-md">
            We couldn&apos;t locate an article matching <code className="font-mono">{slug}</code> in
            your repository.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 pb-20">
      <div className="pb-6 border-b border-[var(--border)] flex flex-col gap-3">
        <Link
          href="/admin/blog"
          className="inline-flex items-center gap-1.5 text-[12px] uppercase tracking-[0.12em] text-[var(--muted)] hover:text-[var(--fg)] transition-colors w-fit"
        >
          <ArrowLeft size={13} />
          <span>Back to Devlogs</span>
        </Link>
        <h1 className="font-display text-[36px] sm:text-[44px] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
          Edit Article
        </h1>
        <p className="text-[14px] text-[var(--muted)] leading-[1.7] max-w-2xl">
          Update content, cover image, summary, or publish status for{" "}
          <span className="text-[var(--fg)] font-medium">{post.title}</span>.
        </p>
      </div>

      <EditPostForm post={post} />
    </div>
  );
}
