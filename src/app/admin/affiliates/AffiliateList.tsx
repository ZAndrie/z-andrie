"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { deleteAffiliateItem, updateAffiliateItem } from "./actions";
import type { GitHubAffiliateItem } from "@/lib/github";
import {
  Trash2,
  Users,
  Loader2,
  Pencil,
  X,
  Check,
  ExternalLink,
  Plus,
  Search,
} from "lucide-react";
import AffiliateForm from "./AffiliateForm";
import Pagination from "@/components/ui/Pagination";
import { useAdminToast } from "@/components/admin/AdminToast";

const ITEMS_PER_PAGE = 24;

const INPUT_CLASS =
  "w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--border-strong)] px-3.5 py-2.5 text-[16px] sm:text-[13px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] focus:ring-2 focus:ring-[var(--fg)]/10 transition-all";
const LABEL_CLASS = "text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] font-medium";

export default function AffiliateList({ items = [] }: { items?: GitHubAffiliateItem[] }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [filter, setFilter] = useState<"all" | "active" | "former">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<GitHubAffiliateItem | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editStatus, setEditStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!editingItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEditingItem(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editingItem]);

  const handleDelete = async (id: string, label: string) => {
    if (!confirm(`Delete "${label}"?`)) return;
    setDeletingId(id);
    const res = await deleteAffiliateItem(id);
    setDeletingId(null);
    if (res?.success) {
      toast.success("Affiliation deleted", `Deleted "${label}".`);
      router.refresh();
    } else {
      toast.error("Delete failed", res?.error || "Could not delete this affiliation.");
    }
  };

  const handleSaveEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingItem) return;

    setSavingEdit(true);
    setEditStatus(null);

    const formData = new FormData(e.currentTarget);
    const position = (formData.get("position") as string).trim();
    const organization = (formData.get("organization") as string).trim();
    const res = await updateAffiliateItem(editingItem.id, {
      position,
      organization,
      period: (formData.get("period") as string).trim(),
      status: (formData.get("status") as string)?.trim() || "Active",
      location: (formData.get("location") as string)?.trim() || "",
      url: (formData.get("url") as string)?.trim() || "",
      description: (formData.get("description") as string)?.trim() || "",
    });

    setSavingEdit(false);

    if (res.success) {
      toast.success("Affiliation saved", `Updated "${position} — ${organization}".`);
      setEditingItem(null);
      setEditStatus(null);
      router.refresh();
    } else {
      const errorText = res.error || "Failed to update affiliation.";
      setEditStatus(errorText);
      toast.error("Save failed", errorText);
    }
  };

  const formerCount = items.filter(
    (item) => (item.status || "").toLowerCase() === "former"
  ).length;
  const activeCount = items.length - formerCount;

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== "all") {
        const isFormer = (item.status || "").toLowerCase() === "former";
        if (filter === "former" ? !isFormer : isFormer) return false;
      }
      if (!q) return true;
      return (
        item.position.toLowerCase().includes(q) ||
        item.organization.toLowerCase().includes(q) ||
        item.period.toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q)
      );
    });
  }, [items, filter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedItems = filteredItems.slice(pageStart, pageStart + ITEMS_PER_PAGE);

  return (
    <div className="flex flex-col gap-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[var(--border)]">
        <div
          role="tablist"
          aria-label="Filter affiliations"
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
            { id: "all", label: `All (${items.length})` },
            { id: "active", label: `Active (${activeCount})` },
            { id: "former", label: `Former (${formerCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilter(tab.id as "all" | "active" | "former");
                setPage(1);
              }}
              className={`px-4 py-2 rounded-full text-[12px] transition-colors cursor-pointer ${
                filter === tab.id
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
              placeholder="Search affiliations…"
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

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className={`px-5 py-2 rounded-full text-[13px] inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
              showForm
                ? "border border-[var(--border-strong)] text-[var(--fg)]"
                : "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] hover:opacity-85"
            }`}
          >
            {showForm ? <X size={14} /> : <Plus size={14} />}
            <span>{showForm ? "Close" : "Add affiliation"}</span>
          </button>
        </div>
      </div>

      {/* Create Form */}
      {showForm && (
        <AffiliateForm
          onClose={() => setShowForm(false)}
          onSuccess={() => {
            setShowForm(false);
            setPage(1);
          }}
        />
      )}

      {/* List or Empty State */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-12 text-center flex flex-col items-center gap-3">
          <Users size={24} strokeWidth={1.5} className="text-[var(--muted)]" />
          <h3 className="font-display text-[24px] text-[var(--fg)]">
            {items.length === 0 ? "No affiliations yet" : "No matching affiliations"}
          </h3>
          <p className="text-[13px] text-[var(--muted)] max-w-md leading-relaxed">
            {items.length === 0 ? (
              <>
                Click <strong className="text-[var(--fg)]">Add affiliation</strong> above to add
                your first organization or position.
              </>
            ) : (
              "Try switching filters or clearing your search query."
            )}
          </p>
        </div>
      ) : (
        <>
          <div className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
            {paginatedItems.map((item, idx) => (
              <div
                key={item.id || idx}
                className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-4"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--muted)] mb-1.5">
                    <span className="font-mono text-[11px] tabular-nums">
                      {String(pageStart + idx + 1).padStart(2, "0")}
                    </span>
                  <span>·</span>
                  <span>{item.status || "Active"}</span>
                  <span>·</span>
                  <span className="tabular-nums">{item.period}</span>
                  {item.location && (
                    <>
                      <span>·</span>
                      <span>{item.location}</span>
                    </>
                  )}
                </div>

                <h4 className="font-display text-[26px] leading-[1.12] text-[var(--fg)]">
                  {item.position}
                </h4>
                <p className="text-[14px] font-medium text-[var(--fg)]/85 mt-1">
                  {item.organization}
                </p>

                {item.description && (
                  <p className="text-[13px] text-[var(--muted)] mt-2.5 leading-[1.68] max-w-2xl">
                    {item.description}
                  </p>
                )}

                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 mt-2 text-[12px] text-[var(--muted)] hover:text-[var(--fg)] underline underline-offset-4"
                  >
                    <span>{item.url}</span>
                    <ExternalLink size={11} />
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(item);
                    setEditStatus(null);
                  }}
                  className="p-2 rounded-full border border-[var(--border)] hover:border-[var(--fg)] text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
                  title="Edit affiliation"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={() =>
                    handleDelete(item.id, `${item.position} — ${item.organization}`)
                  }
                  className="p-2 rounded-full border border-[var(--border)] hover:border-red-500/70 text-[var(--muted)] hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-50 cursor-pointer"
                  title="Delete affiliation"
                >
                  {deletingId === item.id ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Trash2 size={14} />
                  )}
                </button>
              </div>
              </div>
            ))}
          </div>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredItems.length}
            itemLabel={filteredItems.length === 1 ? "affiliation" : "affiliations"}
            onPageChange={setPage}
            compact
          />
        </>
      )}

      {/* Edit Modal */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit affiliation"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-xl rounded-[22px] bg-[var(--surface)] border border-[var(--border-strong)] p-6 md:p-8 flex flex-col gap-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-display text-[26px] text-[var(--fg)]">Edit affiliation</h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-[var(--muted)] hover:text-[var(--fg)] p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {editStatus && (
              <p className="text-[13px] px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)]">
                {editStatus}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label className={LABEL_CLASS}>Position *</label>
                <input
                  name="position"
                  required
                  defaultValue={editingItem.position}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className={LABEL_CLASS}>Organization *</label>
                <input
                  name="organization"
                  required
                  defaultValue={editingItem.organization}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label className={LABEL_CLASS}>Period *</label>
                <input
                  name="period"
                  required
                  defaultValue={editingItem.period}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className={LABEL_CLASS}>Status</label>
                <select
                  name="status"
                  defaultValue={editingItem.status || "Active"}
                  className={INPUT_CLASS}
                >
                  <option value="Active">Active</option>
                  <option value="Officer">Officer</option>
                  <option value="Appointed">Appointed</option>
                  <option value="Member">Member</option>
                  <option value="Former">Former</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className={LABEL_CLASS}>Location</label>
                <input
                  name="location"
                  defaultValue={editingItem.location || ""}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Website / URL</label>
              <input
                name="url"
                type="url"
                defaultValue={editingItem.url || ""}
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Description</label>
              <textarea
                name="description"
                rows={3}
                defaultValue={editingItem.description || ""}
                className={`${INPUT_CLASS} resize-y`}
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded-full border border-[var(--border)] text-[13px] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[13px] hover:opacity-85 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {savingEdit ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                <span>{savingEdit ? "Saving…" : "Save changes"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
