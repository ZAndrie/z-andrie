"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  Plus,
  Mail,
  Trash2,
  Pencil,
  Loader2,
  Check,
  CheckCircle2,
  AlertCircle,
  Inbox,
  ExternalLink,
} from "lucide-react";
import type { GitHubMessageItem } from "@/lib/github";
import { createMessageEntry, updateMessageEntry, deleteMessageEntry } from "./actions";
import Pagination from "@/components/ui/Pagination";
import { useAdminToast } from "@/components/admin/AdminToast";

const ITEMS_PER_PAGE = 24;

const INPUT_CLASS =
  "w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--border-strong)] px-3.5 py-2.5 text-[16px] sm:text-[13px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] focus:ring-2 focus:ring-[var(--fg)]/10 transition-all";
const LABEL_CLASS = "text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] font-medium";

const STATUS_LABELS: Record<GitHubMessageItem["status"], string> = {
  unread: "Unread",
  read: "Read",
  replied: "Replied",
  archived: "Archived",
};

export default function MessageList({
  initialMessages,
}: {
  initialMessages: GitHubMessageItem[];
}) {
  const router = useRouter();
  const toast = useAdminToast();
  const [messages, setMessages] = useState<GitHubMessageItem[]>(initialMessages);
  const [statusFilter, setStatusFilter] = useState<
    "all" | GitHubMessageItem["status"]
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<GitHubMessageItem | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    if (!editingItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEditingItem(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editingItem]);

  const counts = useMemo(() => {
    return {
      all: messages.length,
      unread: messages.filter((m) => m.status === "unread").length,
      read: messages.filter((m) => m.status === "read").length,
      replied: messages.filter((m) => m.status === "replied").length,
      archived: messages.filter((m) => m.status === "archived").length,
    };
  }, [messages]);

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((m) => {
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q) ||
        (m.notes || "").toLowerCase().includes(q)
      );
    });
  }, [messages, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredMessages.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const visibleMessages = filteredMessages.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);

    const formData = new FormData(e.currentTarget);
    const res = await createMessageEntry({
      name: String(formData.get("name") || ""),
      email: String(formData.get("email") || ""),
      message: String(formData.get("message") || ""),
      status: (formData.get("status") as GitHubMessageItem["status"]) || "unread",
      notes: String(formData.get("notes") || ""),
    });

    setCreating(false);
    if (res.success && res.item) {
      setMessages((prev) => [res.item!, ...prev]);
      setShowCreateForm(false);
      setPage(1);
      const msg = `Logged inquiry from ${res.item.name}.`;
      setFeedback({ type: "success", text: msg });
      toast.success("Inquiry logged", msg);
      router.refresh();
    } else {
      const errorText = res.error || "Could not log inquiry.";
      setFeedback({ type: "error", text: errorText });
      toast.error("Save failed", errorText);
    }
  };

  const handleQuickStatus = async (
    item: GitHubMessageItem,
    nextStatus: GitHubMessageItem["status"]
  ) => {
    if (item.status === nextStatus) return;
    setUpdatingId(item.id);
    setFeedback(null);

    const previous = item.status;
    setMessages((prev) =>
      prev.map((m) => (m.id === item.id ? { ...m, status: nextStatus } : m))
    );

    const res = await updateMessageEntry(item.id, { status: nextStatus });
    setUpdatingId(null);

    if (res.success) {
      const msg = `Marked inquiry from ${item.name} as ${STATUS_LABELS[nextStatus]}.`;
      setFeedback({ type: "success", text: msg });
      toast.success("Status updated", msg);
      router.refresh();
    } else {
      setMessages((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, status: previous } : m))
      );
      const errorText = res.error || "Failed to update status.";
      setFeedback({ type: "error", text: errorText });
      toast.error("Update failed", errorText);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingItem) return;

    setSavingEdit(true);
    setFeedback(null);

    const formData = new FormData(e.currentTarget);
    const res = await updateMessageEntry(editingItem.id, {
      name: String(formData.get("name") || ""),
      email: String(formData.get("email") || ""),
      message: String(formData.get("message") || ""),
      status: (formData.get("status") as GitHubMessageItem["status"]) || editingItem.status,
      notes: String(formData.get("notes") || ""),
    });

    setSavingEdit(false);
    if (res.success && res.item) {
      setMessages((prev) => prev.map((m) => (m.id === editingItem.id ? res.item! : m)));
      setEditingItem(null);
      setFeedback({ type: "success", text: "Message entry updated." });
      toast.success("Inquiry saved", `Updated entry from ${res.item.name}.`);
      router.refresh();
    } else {
      const errorText = res.error || "Failed to update message.";
      setFeedback({ type: "error", text: errorText });
      toast.error("Save failed", errorText);
    }
  };

  const handleDelete = async (item: GitHubMessageItem) => {
    if (!confirm(`Delete message from "${item.name}"?`)) return;
    setDeletingId(item.id);
    setFeedback(null);

    const res = await deleteMessageEntry(item.id);
    setDeletingId(null);

    if (res.success) {
      setMessages((prev) => prev.filter((m) => m.id !== item.id));
      const msg = `Deleted message from ${item.name}.`;
      setFeedback({ type: "success", text: msg });
      toast.success("Inquiry deleted", msg);
      router.refresh();
    } else {
      const errorText = res.error || "Failed to delete message.";
      setFeedback({ type: "error", text: errorText });
      toast.error("Delete failed", errorText);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 pb-5 border-b border-[var(--border)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter messages by status"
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
            {(["all", "unread", "read", "replied", "archived"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setStatusFilter(tab);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-full text-[12px] capitalize transition-colors cursor-pointer ${
                  statusFilter === tab
                    ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] font-medium"
                    : "border border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)]"
                }`}
              >
                {tab} ({counts[tab]})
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
                placeholder="Search inquiries…"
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
              onClick={() => setShowCreateForm((v) => !v)}
              className={`px-5 py-2 rounded-full text-[13px] inline-flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                showCreateForm
                  ? "border border-[var(--border-strong)] text-[var(--fg)]"
                  : "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] hover:opacity-85"
              }`}
            >
              {showCreateForm ? <X size={14} /> : <Plus size={14} />}
              <span>{showCreateForm ? "Close" : "Log inquiry"}</span>
            </button>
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
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Create Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--card-shadow)] p-6 md:p-8 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <h3 className="font-display text-[24px] text-[var(--fg)]">Log an inquiry</h3>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Sender Name *</label>
              <input name="name" required placeholder="e.g. Jane Santos" className={INPUT_CLASS} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Email Address *</label>
              <input
                name="email"
                type="email"
                required
                placeholder="jane@company.com"
                className={INPUT_CLASS}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Status</label>
              <select name="status" defaultValue="unread" className={INPUT_CLASS}>
                <option value="unread">Unread</option>
                <option value="read">Read</option>
                <option value="replied">Replied</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className={LABEL_CLASS}>Message *</label>
            <textarea
              name="message"
              required
              rows={3}
              placeholder="Project details, inquiry, or collaboration note…"
              className={`${INPUT_CLASS} resize-y`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className={LABEL_CLASS}>Internal Notes</label>
            <input
              name="notes"
              placeholder="Optional follow-up reminder or budget note…"
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 rounded-full border border-[var(--border)] text-[13px] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-5 py-2 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[13px] hover:opacity-85 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {creating && <Loader2 size={14} className="animate-spin" />}
              <span>{creating ? "Saving…" : "Save inquiry"}</span>
            </button>
          </div>
        </form>
      )}

      {/* List or Empty State */}
      {filteredMessages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-12 text-center flex flex-col items-center gap-3">
          <Inbox size={24} strokeWidth={1.5} className="text-[var(--muted)]" />
          <h3 className="font-display text-[24px] text-[var(--fg)]">
            {messages.length === 0 ? "No archived inquiries yet" : "No matching inquiries"}
          </h3>
          <p className="text-[13px] text-[var(--muted)] max-w-md leading-relaxed">
            {messages.length === 0
              ? "New messages submitted through your portfolio contact form are logged here automatically alongside Gmail delivery, or you can click Log inquiry above."
              : "Try switching status filters or clearing your search query."}
          </p>
        </div>
      ) : (
        <>
          <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
            {visibleMessages.map((item) => {
              const isUpdating = updatingId === item.id;
              const isDeleting = deletingId === item.id;
              return (
                <article
                  key={item.id}
                  className={`py-6 flex flex-col gap-3.5 ${
                    item.status === "archived" ? "opacity-65" : ""
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--muted)] mb-1">
                        <span
                          className={`inline-flex items-center gap-1.5 ${
                            item.status === "unread"
                              ? "text-[var(--fg)] font-medium"
                              : "text-[var(--muted)]"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              item.status === "unread"
                                ? "bg-[var(--fg)]"
                                : "bg-[var(--muted)]/50"
                            }`}
                          />
                          {STATUS_LABELS[item.status]}
                        </span>
                        <span>·</span>
                        <span
                          suppressHydrationWarning
                          className="font-mono text-[11px] tabular-nums"
                        >
                          {new Date(item.createdAt).toLocaleString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            timeZone: "Asia/Manila",
                          })}
                        </span>
                      </div>

                      <h4 className="font-display text-[24px] leading-snug text-[var(--fg)]">
                        {item.name}
                      </h4>
                      <a
                        href={`mailto:${item.email}`}
                        className="text-[13px] text-[var(--muted)] hover:text-[var(--fg)] underline underline-offset-4 break-all"
                      >
                        {item.email}
                      </a>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={item.status}
                        disabled={isUpdating}
                        onChange={(e) =>
                          handleQuickStatus(
                            item,
                            e.target.value as GitHubMessageItem["status"]
                          )
                        }
                        aria-label={`Change status for ${item.name}`}
                        className="px-3 py-1.5 rounded-full bg-[var(--bg)] border border-[var(--border)] text-[12px] text-[var(--fg)] focus:outline-none focus:border-[var(--fg)] cursor-pointer disabled:opacity-50"
                      >
                        <option value="unread">Unread</option>
                        <option value="read">Read</option>
                        <option value="replied">Replied</option>
                        <option value="archived">Archived</option>
                      </select>

                      <a
                        href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                          item.email
                        )}&su=${encodeURIComponent(`Re: Portfolio Inquiry — ${item.name}`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] hover:border-[var(--fg)] text-[12px] text-[var(--fg)] transition-colors"
                      >
                        <Mail size={12} />
                        <span>Reply</span>
                        <ExternalLink size={11} />
                      </a>

                      <button
                        type="button"
                        onClick={() => setEditingItem(item)}
                        className="p-2 rounded-full border border-[var(--border)] hover:border-[var(--fg)] text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
                        title="Edit inquiry & notes"
                      >
                        <Pencil size={13} />
                      </button>

                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleDelete(item)}
                        className="p-2 rounded-full border border-[var(--border)] hover:border-red-500/70 text-[var(--muted)] hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-50 cursor-pointer"
                        title="Delete inquiry"
                      >
                        {isDeleting ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Trash2 size={13} />
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="text-[14px] text-[var(--fg)]/90 leading-[1.7] whitespace-pre-wrap rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4">
                    {item.message}
                  </p>

                  {item.notes && (
                    <p className="text-[12px] text-[var(--muted)] leading-relaxed">
                      <span className="uppercase tracking-[0.1em] text-[10px] mr-2">Notes:</span>
                      {item.notes}
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredMessages.length}
            itemLabel={filteredMessages.length === 1 ? "inquiry" : "inquiries"}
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
          aria-label="Edit inquiry"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-xl rounded-[22px] bg-[var(--surface)] border border-[var(--border-strong)] p-6 md:p-8 flex flex-col gap-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-display text-[26px] text-[var(--fg)]">Edit inquiry</h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-[var(--muted)] hover:text-[var(--fg)] p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label className={LABEL_CLASS}>Sender Name *</label>
                <input
                  name="name"
                  required
                  defaultValue={editingItem.name}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className={LABEL_CLASS}>Email Address *</label>
                <input
                  name="email"
                  type="email"
                  required
                  defaultValue={editingItem.email}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Status</label>
              <select name="status" defaultValue={editingItem.status} className={INPUT_CLASS}>
                <option value="unread">Unread</option>
                <option value="read">Read</option>
                <option value="replied">Replied</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Message *</label>
              <textarea
                name="message"
                required
                rows={4}
                defaultValue={editingItem.message}
                className={`${INPUT_CLASS} resize-y`}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Internal Notes</label>
              <textarea
                name="notes"
                rows={2}
                defaultValue={editingItem.notes || ""}
                placeholder="Private notes, follow-up date, or outcome…"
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
