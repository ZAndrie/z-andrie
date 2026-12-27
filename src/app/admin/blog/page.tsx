import Link from "next/link";
import { Plus, ExternalLink, FileText } from "lucide-react";
import { fetchGitHubBlogPosts } from "@/lib/github";

export const dynamic = "force-dynamic";

export default async function BlogAdminPage() {
  const posts = await fetchGitHubBlogPosts();

  return (
    <div className="flex flex-col gap-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[var(--border)]">
        <div>
          <p className="text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] mb-2">
            06 · Devlogs
          </p>
          <h1 className="font-display text-[36px] sm:text-[44px] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
            Devlogs &amp; Field Notes
          </h1>
          <p className="text-[14px] text-[var(--muted)] leading-[1.7] max-w-2xl mt-2">
            Engineering writeups, architecture notes, and release logs synced to GitHub.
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

      {posts.length === 0 ? (
        <div className="border border-dashed border-[var(--border-strong)] p-14 flex flex-col items-center justify-center text-center gap-3">
          <FileText size={24} strokeWidth={1.5} className="text-[var(--muted)]" />
          <h3 className="font-display text-[24px] text-[var(--fg)]">No articles yet</h3>
          <p className="text-[13px] text-[var(--muted)] max-w-md">
            Start your first engineering note using the button above.
          </p>
        </div>
      ) : (
        <div className="border border-[var(--border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border)] text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                  <th className="py-3.5 px-4">Title &amp; Excerpt</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Format</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] text-[13px]">
                {posts.map((post) => (
                  <tr
                    key={post.id}
                    className="hover:bg-[var(--bg-elevated)]/60 transition-colors"
                  >
                    <td className="py-4 px-4">
                      <div className="font-display text-[20px] leading-snug text-[var(--fg)]">
                        {post.title}
                      </div>
                      <div className="text-[12px] text-[var(--muted)] line-clamp-1 mt-0.5">
                        {post.excerpt}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[12px] ${
                          post.published ? "text-[var(--fg)]" : "text-[var(--muted)]"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            post.published ? "bg-[var(--fg)]" : "bg-[var(--muted)]/50"
                          }`}
                        />
                        {post.published ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-mono text-[11px] text-[var(--muted)]">
                      {post.editorType === "json" ? "Block" : "Markdown"}
                    </td>
                    <td className="py-4 px-4 font-mono text-[12px] text-[var(--muted)]">
                      {new Date(post.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <a
                        href={post.githubUrl || `/blog/${post.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 p-2 text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                        title="Open article"
                      >
                        <ExternalLink size={14} />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
