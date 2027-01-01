"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  ExternalLink,
  FileText,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { GitHubBlogPost } from "@/lib/github";
import { toSafeImageUrl } from "@/lib/urlSafety";
import Pagination from "@/components/ui/Pagination";
import { useAdminToast } from "@/components/admin/AdminToast";

const ITEMS_PER_PAGE = 24;

export default function BlogList({ initialPosts }: { initialPosts: GitHubBlogPost[] }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [posts, setPosts] = useState<GitHubBlogPost[]>(initialPosts);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [page, setPage] = useState(1);
  const [togglingSlug, setTogglingSlug] = useState<string | null>(null);
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  useEffect(() => {
    setPosts(initialPosts);
  }, [initialPosts]);

  const publishedCount = posts.filter((p) => p.published).length;
  const draftCount = posts.length - publishedCount;

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (statusFilter === "published" && !post.published) return false;
      if (statusFilter === "draft" && post.published) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.slug.toLowerCase().includes(q) ||
        (post.category || "").toLowerCase().includes(q)
      );
    });
  }, [posts, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const visiblePosts = filteredPosts.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const handleTogglePublished = async (post: GitHubBlogPost) => {
    const nextPublished = !post.published;
    setTogglingSlug(post.slug);
    setFeedback(null);

    setPosts((prev) =>
      prev.map((item) =>
        item.slug === post.slug ? { ...item, published: nextPublished } : item
      )
    );

    try {
      const res = await fetch("/api/admin/blog", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: post.slug,
          filePath: post.filePath,
          published: nextPublished,
        }),
      });

      if (res.ok) {
        const msg = `"${post.title}" is now ${nextPublished ? "published" : "saved as a draft"}.`;
        setFeedback({ type: "success", text: msg });
        toast.success(nextPublished ? "Article published" : "Moved to drafts", msg);
        router.refresh();
      } else {
        const err = await res.json().catch(() => ({}));
        setPosts((prev) =>
          prev.map((item) =>
            item.slug === post.slug ? { ...item, published: !nextPublished } : item
          )
        );
        const errorText = err.message || "Could not update article status.";
        setFeedback({ type: "error", text: errorText });
        toast.error("Update failed", errorText);
      }
    } catch {
      setPosts((prev) =>
        prev.map((item) =>
          item.slug === post.slug ? { ...item, published: !nextPublished } : item
        )
      );
      const errorText = "Network error while updating article status.";
      setFeedback({ type: "error", text: errorText });
      toast.error("Update failed", errorText);
    } finally {
      setTogglingSlug(null);
    }
  };

  const handleDelete = async (post: GitHubBlogPost) => {
    if (!confirm(`Permanently delete "${post.title}"? This removes the file from your repository.`)) {
      return;
    }

    setDeletingSlug(post.slug);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/blog", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: post.slug,
          filePath: post.filePath,
        }),
      });

      if (res.ok) {
        setPosts((prev) => prev.filter((item) => item.slug !== post.slug));
        const msg = `Deleted "${post.title}".`;
        setFeedback({ type: "success", text: msg });
        toast.success("Article deleted", msg);
        router.refresh();
      } else {
        const err = await res.json().catch(() => ({}));
        const errorText = err.message || "Could not delete article.";
        setFeedback({ type: "error", text: errorText });
        toast.error("Delete failed", errorText);
      }
    } catch {
      const errorText = "Network error while deleting article.";
      setFeedback({ type: "error", text: errorText });
      toast.error("Delete failed", errorText);
    } finally {
      setDeletingSlug(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 pb-5 border-b border-[var(--border)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter articles by status"
            onKeyDown={(e) => {
              if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
              const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button"));
              const idx = tabs.indexOf(e.target as HTMLButtonElement);
              if (idx === -1) return;
              e.preventDefault();
              const next =
                e.key === "ArrowRight"
                  ? tabs[(idx + 1) % tabs.length]
                  : tabs[(idx - 1 + tabs.length) % tabs.length];
              next?.focus();
              next?.click();
            }}
            className="flex flex-wrap items-center gap-1.5"
          >
            {[
              { id: "all", label: `All (${posts.length})` },
              { id: "published", label: `Published (${publishedCount})` },
              { id: "draft", label: `Drafts (${draftCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id as typeof statusFilter);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-full text-[12px] transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] font-medium"
                    : "border border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)] pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search articles…"
              className="w-full pl-9 pr-8 py-2 rounded-full bg-[var(--bg)] border border-[var(--border)] text-[12px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-[13px] flex items-center justify-between gap-3 ${
              feedback.type === "error"
                ? "border-red-500/60 text-red-600 dark:text-red-400 bg-[var(--surface)]"
                : "border-[var(--border-strong)] text-[var(--fg)] bg-[var(--surface)]"
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === "success" ? (
                <CheckCircle2 size={15} className="shrink-0" />
              ) : (
                <AlertCircle size={15} className="shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              aria-label="Dismiss message"
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      {filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-14 flex flex-col items-center justify-center text-center gap-3">
          <FileText size={24} strokeWidth={1.5} className="text-[var(--muted)]" />
          <h3 className="font-display text-[24px] text-[var(--fg)]">
            {posts.length === 0 ? "No articles yet" : "No matching articles"}
          </h3>
          <p className="text-[13px] text-[var(--muted)] max-w-md">
            {posts.length === 0
              ? "Start your first engineering note using the New article button above."
              : "Try switching status filters or clearing your search query."}
          </p>
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--card-shadow)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border)] text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                    <th className="py-3.5 px-4">Cover</th>
                    <th className="py-3.5 px-4">Title &amp; Excerpt</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] text-[13px]">
                  {visiblePosts.map((post) => {
                    const safeCover = toSafeImageUrl(post.coverImage);
                    const isToggling = togglingSlug === post.slug;
                    const isDeleting = deletingSlug === post.slug;

                    return (
                      <tr
                        key={post.slug}
                        className={`hover:bg-[var(--bg-elevated)]/60 transition-colors ${
                          !post.published ? "opacity-75" : ""
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <div className="w-16 h-10 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border)] overflow-hidden shrink-0 flex items-center justify-center">
                            {safeCover ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={safeCover}
                                alt={post.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <FileText size={14} className="text-[var(--muted)]" />
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 max-w-md">
                          <div className="font-display text-[19px] leading-snug text-[var(--fg)] line-clamp-1">
                            {post.title}
                          </div>
                          <div className="text-[12px] text-[var(--muted)] line-clamp-1 mt-0.5">
                            {post.excerpt || post.slug}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            disabled={isToggling}
                            onClick={() => handleTogglePublished(post)}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--border)] hover:border-[var(--fg)] text-[12px] text-[var(--fg)] transition-colors disabled:opacity-50 cursor-pointer"
                            title={post.published ? "Move to Draft" : "Publish article"}
                          >
                            {isToggling ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : post.published ? (
                              <Eye size={12} />
                            ) : (
                              <EyeOff size={12} />
                            )}
                            <span>{post.published ? "Published" : "Draft"}</span>
                          </button>
                        </td>

                        <td
                          suppressHydrationWarning
                          className="py-3.5 px-4 font-mono text-[12px] text-[var(--muted)] whitespace-nowrap"
                        >
                          {new Date(post.createdAt).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            timeZone: "UTC",
                          })}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {post.published && (
                              <Link
                                href={`/blog/${post.slug}`}
                                target="_blank"
                                className="p-2 text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                                title="View live article"
                              >
                                <ExternalLink size={14} />
                              </Link>
                            )}
                            <Link
                              href={`/admin/blog/${post.slug}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--border)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] text-[12px] text-[var(--fg)] transition-colors"
                            >
                              <Pencil size={11} />
                              <span>Edit</span>
                            </Link>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => handleDelete(post)}
                              className="p-2 text-[var(--muted)] hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-50 cursor-pointer"
                              title="Delete article"
                            >
                              {isDeleting ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Trash2 size={14} />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredPosts.length}
            itemLabel={filteredPosts.length === 1 ? "article" : "articles"}
            onPageChange={setPage}
            compact
          />
        </>
      )}
    </div>
  );
}
