"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  ExternalLink,
  Code2,
  Edit3,
  Eye,
  EyeOff,
  LayoutGrid,
  List,
  Plus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Info,
  Trash2,
} from "lucide-react";
import { GitHubProject } from "@/lib/github";
import { toggleProjectVisibility, deleteProject } from "./actions";
import ProjectForm from "./ProjectForm";
import Pagination from "@/components/ui/Pagination";
import { useAdminToast } from "@/components/admin/AdminToast";

const ITEMS_PER_PAGE = 8;

export default function ProjectList({ projects: initialProjects }: { projects: GitHubProject[] }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [projects, setProjects] = useState<GitHubProject[]>(initialProjects);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [statusFilter, setStatusFilter] = useState<"all" | "visible" | "hidden">("all");
  const [page, setPage] = useState(1);
  const [showDispatchForm, setShowDispatchForm] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  useEffect(() => {
    setProjects(initialProjects);
  }, [initialProjects]);

  const totalCount = projects.length;
  const hiddenCount = projects.filter((p) => p.hidden).length;
  const visibleCount = totalCount - hiddenCount;

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (statusFilter === "visible" && p.hidden) return false;
      if (statusFilter === "hidden" && !p.hidden) return false;

      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        p.title?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q) ||
        p.subtitle?.toLowerCase().includes(q) ||
        p.language?.toLowerCase().includes(q)
      );
    });
  }, [projects, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedProjects = filteredProjects.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const handleToggleHide = async (project: GitHubProject) => {
    const nextHidden = !project.hidden;
    setTogglingId(project.id);
    setFeedbackMessage(null);

    setProjects((prev) =>
      prev.map((p) => (p.id === project.id ? { ...p, hidden: nextHidden } : p))
    );

    const res = await toggleProjectVisibility(project.id, nextHidden, {
      title: project.title,
      category: project.category,
      subtitle: project.subtitle,
      imageUrl: project.imageUrl,
      githubUrl: project.githubUrl,
      projectUrl: project.projectUrl,
    });

    setTogglingId(null);

    if (res.success) {
      if (res.syncedToGitHub) {
        const msg = `"${project.title}" is now ${nextHidden ? "hidden from" : "visible on"} your portfolio.`;
        setFeedbackMessage({ type: "success", text: msg });
        toast.success("Visibility updated", msg);
      } else {
        const msg =
          res.warning ||
          `"${project.title}" is now ${nextHidden ? "hidden" : "visible"}.`;
        setFeedbackMessage({ type: "info", text: msg });
        toast.info("Visibility updated", msg);
      }
      router.refresh();
      setTimeout(() => setFeedbackMessage(null), 6000);
    } else {
      setProjects((prev) =>
        prev.map((p) => (p.id === project.id ? { ...p, hidden: !nextHidden } : p))
      );
      const errorText = res.error || "Failed to update project visibility.";
      setFeedbackMessage({ type: "error", text: errorText });
      toast.error("Update failed", errorText);
    }
  };

  const handleDelete = async (project: GitHubProject) => {
    const isSynced = project.id.startsWith("gh-");
    const confirmText = isSynced
      ? `Remove "${project.title}" from your public portfolio? (Your GitHub repository itself will NOT be deleted.)`
      : `Permanently delete custom project "${project.title}"?`;

    if (!confirm(confirmText)) return;

    setDeletingId(project.id);
    setFeedbackMessage(null);

    const res = await deleteProject(project.id, { title: project.title });
    setDeletingId(null);

    if (res.success) {
      if (res.removedFromPortfolioOnly) {
        setProjects((prev) =>
          prev.map((p) => (p.id === project.id ? { ...p, hidden: true } : p))
        );
      } else {
        setProjects((prev) => prev.filter((p) => p.id !== project.id));
      }
      const msg = res.message || `Deleted "${project.title}".`;
      setFeedbackMessage({ type: "success", text: msg });
      toast.success(isSynced ? "Removed from portfolio" : "Project deleted", msg);
      router.refresh();
    } else {
      const errorText = res.error || "Failed to delete project.";
      setFeedbackMessage({ type: "error", text: errorText });
      toast.error("Delete failed", errorText);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 pb-5 border-b border-[var(--border)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "all", label: `All (${totalCount})` },
              { id: "visible", label: `Visible (${visibleCount})` },
              { id: "hidden", label: `Hidden (${hiddenCount})` },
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

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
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
                placeholder="Search projects…"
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
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="flex items-center border border-[var(--border)] rounded-full p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  viewMode === "table"
                    ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)]"
                    : "text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
                title="Table view"
              >
                <List size={14} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)]"
                    : "text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
                title="Grid view"
              >
                <LayoutGrid size={14} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowDispatchForm(!showDispatchForm)}
              className={`px-5 py-2 rounded-full text-[13px] inline-flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                showDispatchForm
                  ? "border border-[var(--border-strong)] text-[var(--fg)]"
                  : "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] hover:opacity-85"
              }`}
            >
              {showDispatchForm ? <X size={14} /> : <Plus size={14} />}
              <span>{showDispatchForm ? "Close" : "New project"}</span>
            </button>
          </div>
        </div>

        {feedbackMessage && (
          <div
            className={`p-3.5 border text-[13px] flex items-center justify-between gap-3 ${
              feedbackMessage.type === "error"
                ? "border-red-500/60 text-red-600 dark:text-red-400 bg-[var(--bg-elevated)]"
                : "border-[var(--border-strong)] text-[var(--fg)] bg-[var(--bg-elevated)]"
            }`}
          >
            <div className="flex items-center gap-2">
              {feedbackMessage.type === "success" ? (
                <CheckCircle2 size={15} className="shrink-0" />
              ) : feedbackMessage.type === "info" ? (
                <Info size={15} className="shrink-0" />
              ) : (
                <AlertCircle size={15} className="shrink-0" />
              )}
              <span>{feedbackMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackMessage(null)}
              className="text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      {showDispatchForm && (
        <ProjectForm
          onClose={() => setShowDispatchForm(false)}
          onSuccess={() => {
            setShowDispatchForm(false);
            setFeedbackMessage({
              type: "success",
              text: "Project saved.",
            });
            router.refresh();
          }}
        />
      )}

      {viewMode === "table" ? (
        <div className="border border-[var(--border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                  <th className="py-3.5 px-4">Cover</th>
                  <th className="py-3.5 px-4">Project</th>
                  <th className="py-3.5 px-4">Stack</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-center">Visibility</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] text-[13px]">
                {paginatedProjects.map((p) => {
                  const isHidden = Boolean(p.hidden);
                  const isToggling = togglingId === p.id;
                  const isDeleting = deletingId === p.id;
                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-[var(--bg-elevated)]/60 transition-colors ${
                        isHidden ? "opacity-60" : ""
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="w-16 h-10 bg-[var(--bg-elevated)] border border-[var(--border)] overflow-hidden shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.imageUrl}
                            alt={p.title}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLElement).setAttribute(
                                "src",
                                "/download/Landing page.jpg"
                              );
                            }}
                          />
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-display text-[19px] leading-snug text-[var(--fg)] line-clamp-1">
                          {p.title}
                        </div>
                        <div className="text-[12px] text-[var(--muted)]">{p.category}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-mono text-[11px] text-[var(--muted)]">
                          {p.language || "General"}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[12px] ${
                            isHidden ? "text-[var(--muted)]" : "text-[var(--fg)]"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isHidden ? "bg-[var(--muted)]/50" : "bg-[var(--fg)]"
                            }`}
                          />
                          {isHidden ? "Hidden" : "Visible"}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => handleToggleHide(p)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--border)] hover:border-[var(--fg)] text-[12px] text-[var(--fg)] transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {isToggling ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : isHidden ? (
                            <Eye size={12} />
                          ) : (
                            <EyeOff size={12} />
                          )}
                          <span>{isHidden ? "Show" : "Hide"}</span>
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {p.projectUrl && (
                            <a
                              href={p.projectUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-2 text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                              title="Open live URL"
                            >
                              <ExternalLink size={14} />
                            </a>
                          )}
                          {p.githubUrl && (
                            <a
                              href={p.githubUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-2 text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                              title="Open GitHub repository"
                            >
                              <Code2 size={14} />
                            </a>
                          )}
                          <Link
                            href={`/admin/projects/${p.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--border)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] hover:border-[var(--inverse-bg)] text-[12px] text-[var(--fg)] transition-colors"
                          >
                            <Edit3 size={11} />
                            <span>Edit</span>
                          </Link>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDelete(p)}
                            className="p-2 text-[var(--muted)] hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-50 cursor-pointer"
                            title={
                              p.id.startsWith("gh-")
                                ? "Remove from portfolio"
                                : "Delete project"
                            }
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {paginatedProjects.map((p) => {
            const isHidden = Boolean(p.hidden);
            const isToggling = togglingId === p.id;
            const isDeleting = deletingId === p.id;
            return (
              <div
                key={p.id}
                className={`border border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--bg)] p-5 flex flex-col gap-4 transition-colors ${
                  isHidden ? "opacity-65" : ""
                }`}
              >
                <div className="relative w-full h-40 bg-[var(--bg-elevated)] border border-[var(--border)] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.imageUrl}
                    alt={p.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLElement).setAttribute("src", "/download/Landing page.jpg");
                    }}
                  />
                </div>

                <div className="flex flex-col flex-1">
                  <div className="flex items-center justify-between text-[11px] text-[var(--muted)] mb-1">
                    <span>{p.category}</span>
                    <span>{isHidden ? "Hidden" : "Visible"}</span>
                  </div>
                  <h4 className="font-display text-[22px] leading-snug text-[var(--fg)] line-clamp-1">
                    {p.title}
                  </h4>
                  <p className="text-[13px] text-[var(--muted)] leading-relaxed mt-1.5 line-clamp-2 flex-1">
                    {p.subtitle}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3.5 border-t border-[var(--border)]">
                  <button
                    type="button"
                    disabled={isToggling}
                    onClick={() => handleToggleHide(p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] hover:border-[var(--fg)] text-[12px] text-[var(--fg)] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isToggling ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : isHidden ? (
                      <Eye size={12} />
                    ) : (
                      <EyeOff size={12} />
                    )}
                    <span>{isHidden ? "Show" : "Hide"}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {p.projectUrl && (
                      <a
                        href={p.projectUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 text-[var(--muted)] hover:text-[var(--fg)]"
                        title="Open live URL"
                      >
                        <ExternalLink size={13} />
                      </a>
                    )}
                    <Link
                      href={`/admin/projects/${p.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[12px] hover:opacity-85 transition-opacity"
                    >
                      <Edit3 size={11} />
                      <span>Edit</span>
                    </Link>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => handleDelete(p)}
                      className="p-1.5 text-[var(--muted)] hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-50 cursor-pointer"
                      title={
                        p.id.startsWith("gh-") ? "Remove from portfolio" : "Delete project"
                      }
                    >
                      {isDeleting ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Trash2 size={13} />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filteredProjects.length > 0 && (
        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filteredProjects.length}
          itemLabel={filteredProjects.length === 1 ? "project" : "projects"}
          onPageChange={setPage}
          compact
        />
      )}

      {filteredProjects.length === 0 && (
        <div className="py-14 text-center border border-dashed border-[var(--border-strong)] flex flex-col items-center gap-2">
          <p className="font-display text-[22px] text-[var(--fg)]">No matching projects</p>
          <p className="text-[13px] text-[var(--muted)]">
            Try switching filters or clearing your search query.
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setPage(1);
              }}
              className="mt-2 text-[13px] text-[var(--fg)] underline underline-offset-4 cursor-pointer"
            >
              Clear search
            </button>
          )}
        </div>
      )}
    </div>
  );
}
