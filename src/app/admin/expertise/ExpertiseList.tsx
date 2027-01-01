"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { deleteExpertiseItem, updateExpertiseItem } from "./actions";
import {
  Trash2,
  Briefcase,
  GraduationCap,
  Wrench,
  Loader2,
  Pencil,
  X,
  Check,
  Plus,
  Search,
} from "lucide-react";
import ExpertiseForm from "./ExpertiseForm";
import Pagination from "@/components/ui/Pagination";
import { useAdminToast } from "@/components/admin/AdminToast";

const ALL_TAB_ITEMS_PER_PAGE = 24;
const CATEGORY_ITEMS_PER_PAGE = 12;
const CATEGORY_RANK: Record<string, number> = {
  skills: 0,
  education: 1,
  experience: 2,
};

const INPUT_CLASS =
  "w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--border-strong)] px-3.5 py-2.5 text-[16px] sm:text-[13px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] focus:ring-2 focus:ring-[var(--fg)]/10 transition-all";
const LABEL_CLASS = "text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] font-medium";

export default function ExpertiseList({ items = [] }: { items?: any[] }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [activeTab, setActiveTab] = useState<"all" | "skills" | "education" | "experience">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editStatus, setEditStatus] = useState<string | null>(null);

  const [editAchievements, setEditAchievements] = useState<string[]>([]);
  const [editAchievementInput, setEditAchievementInput] = useState("");
  const [editIsBulkMode, setEditIsBulkMode] = useState(false);

  useEffect(() => {
    if (!editingItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEditingItem(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editingItem]);

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}"?`)) return;
    setDeletingId(id);
    const res = await deleteExpertiseItem(id);
    setDeletingId(null);
    if (res?.success) {
      toast.success("Entry deleted", `Deleted "${title}".`);
      router.refresh();
    } else {
      toast.error("Delete failed", res?.error || "Could not delete this entry.");
    }
  };

  const handleStartEdit = (item: any) => {
    const initialAchievements: string[] =
      Array.isArray(item.achievements) && item.achievements.length > 0
        ? item.achievements
        : Array.isArray(item.bullets) && item.bullets.length > 0
        ? item.bullets
        : item.desc
        ? item.desc
            .split("\n")
            .map((l: string) => l.trim())
            .filter(Boolean)
        : [];

    setEditingItem({
      ...item,
      desc: item.desc || initialAchievements.join("\n"),
    });
    setEditAchievements(initialAchievements);
    setEditAchievementInput("");
    setEditIsBulkMode(false);
    setEditStatus(null);
  };

  const handleAddEditAchievement = (e?: React.MouseEvent | React.KeyboardEvent) => {
    if (e && "key" in e && e.key !== "Enter") return;
    if (e) e.preventDefault();

    const trimmed = editAchievementInput.trim();
    if (!trimmed) return;

    if (!editAchievements.includes(trimmed)) {
      setEditAchievements((prev) => [...prev, trimmed]);
    }
    setEditAchievementInput("");
  };

  const handleRemoveEditAchievement = (index: number) => {
    setEditAchievements((prev) => prev.filter((_, i) => i !== index));
  };

  const handleEditBulkChange = (text: string) => {
    const lines = text
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    setEditAchievements(lines);
  };

  const handleSaveEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingItem) return;

    setSavingEdit(true);
    setEditStatus(null);

    const formData = new FormData(e.currentTarget);
    const category = formData.get("category") as string;
    const title = (formData.get("title") as string).trim();
    const year = (formData.get("year") as string)?.trim() || "";
    const subtitle = (formData.get("subtitle") as string)?.trim() || "";

    const finalAchievements = [...editAchievements];
    if (editAchievementInput.trim() && !finalAchievements.includes(editAchievementInput.trim())) {
      finalAchievements.push(editAchievementInput.trim());
    }
    const desc = finalAchievements.join("\n");

    const res = await updateExpertiseItem(editingItem.id, {
      category,
      title,
      subtitle,
      year,
      desc,
      bullets: finalAchievements,
      achievements: finalAchievements,
      percentage: editingItem.percentage || "100%",
    });

    setSavingEdit(false);

    if (res.success) {
      toast.success("Entry saved", `Changes to "${title}" have been saved.`);
      setEditingItem(null);
      setEditStatus(null);
      router.refresh();
    } else {
      const errorText = res.error || "Failed to update item on GitHub.";
      setEditStatus(errorText);
      toast.error("Save failed", errorText);
    }
  };

  const allSkillsCount = items.filter((i) => i.category === "skills").length;
  const allEducationCount = items.filter((i) => i.category === "education").length;
  const allExperienceCount = items.filter((i) => i.category === "experience").length;

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items
      .filter((item) => {
        if (activeTab !== "all" && item.category !== activeTab) return false;
        if (!q) return true;
        return (
          String(item.title || "").toLowerCase().includes(q) ||
          String(item.subtitle || "").toLowerCase().includes(q) ||
          String(item.year || "").toLowerCase().includes(q) ||
          String(item.desc || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const rankA = CATEGORY_RANK[a.category] ?? 99;
        const rankB = CATEGORY_RANK[b.category] ?? 99;
        if (rankA !== rankB) return rankA - rankB;
        return (Number(a.order) || 999) - (Number(b.order) || 999);
      });
  }, [items, activeTab, searchQuery]);

  const itemsPerPage = activeTab === "all" ? ALL_TAB_ITEMS_PER_PAGE : CATEGORY_ITEMS_PER_PAGE;
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / itemsPerPage));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = filteredItems.slice(
    (safePage - 1) * itemsPerPage,
    safePage * itemsPerPage
  );

  const skills = paginatedItems.filter((i) => i.category === "skills");
  const education = paginatedItems.filter((i) => i.category === "education");
  const experience = paginatedItems.filter((i) => i.category === "experience");

  const renderSection = (
    title: string,
    data: any[],
    icon: React.ReactNode,
    isSkills: boolean = false
  ) => (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-2.5 text-[var(--fg)]">
          <span className="text-[var(--muted)]">{icon}</span>
          <h4 className="font-display text-[22px] tracking-[-0.015em]">{title}</h4>
        </div>
        <span className="font-mono text-[12px] text-[var(--muted)] tabular-nums">
          {String(data.length).padStart(2, "0")}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.length === 0 ? (
          <div className="col-span-full text-[13px] text-[var(--muted)] py-6 px-5 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]">
            No entries in this category yet.
          </div>
        ) : (
          data.map((item) => {
            const itemCredentials: string[] =
              Array.isArray(item.achievements) && item.achievements.length > 0
                ? item.achievements
                : Array.isArray(item.bullets) && item.bullets.length > 0
                ? item.bullets
                : item.desc
                ? item.desc
                    .split("\n")
                    .map((l: string) => l.trim())
                    .filter(Boolean)
                : [];

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--card-shadow)] p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="flex justify-between items-start gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <span className="font-display text-[22px] leading-snug text-[var(--fg)]">
                        {item.title}
                      </span>
                      {!isSkills && item.year && (
                        <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                          {item.year}
                        </span>
                      )}
                    </div>
                    {item.subtitle && (
                      <p className="text-[13px] text-[var(--muted)] mt-1">{item.subtitle}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(item)}
                      className="p-2 rounded-full border border-[var(--border)] hover:border-[var(--fg)] text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
                      title="Edit entry"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDelete(item.id, item.title)}
                      className="p-2 rounded-full border border-[var(--border)] hover:border-red-500/70 text-[var(--muted)] hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-50 cursor-pointer"
                      title="Delete entry"
                    >
                      {deletingId === item.id ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Trash2 size={13} />
                      )}
                    </button>
                  </div>
                </div>

                {itemCredentials.length > 0 ? (
                  <div className="pt-3 border-t border-[var(--border)] flex flex-wrap gap-1.5">
                    {itemCredentials.map((ach, idx) => (
                      <span
                        key={idx}
                        className="text-[12px] text-[var(--fg)]/85 bg-[var(--bg)] border border-[var(--border)] rounded-lg px-2.5 py-1"
                      >
                        {ach}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-[12px]">
                    <span className="text-[var(--muted)]">No highlights recorded</span>
                    <button
                      type="button"
                      onClick={() => handleStartEdit(item)}
                      className="text-[var(--fg)] hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus size={12} />
                      <span>Add highlights</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-8">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[var(--border)]">
        <div
          role="tablist"
          aria-label="Filter expertise entries"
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
            { id: "skills", label: `Skills (${allSkillsCount})` },
            { id: "education", label: `Education (${allEducationCount})` },
            { id: "experience", label: `Experience (${allExperienceCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id as typeof activeTab);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-full text-[12px] transition-colors cursor-pointer ${
                activeTab === tab.id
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
              placeholder="Search expertise…"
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
            onClick={() => setShowForm(!showForm)}
            className={`px-5 py-2 rounded-full text-[13px] inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
              showForm
                ? "border border-[var(--border-strong)] text-[var(--fg)]"
                : "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] hover:opacity-85"
            }`}
          >
            {showForm ? <X size={14} /> : <Plus size={14} />}
            <span>{showForm ? "Close" : "Add entry"}</span>
          </button>
        </div>
      </div>

      {showForm && (
        <ExpertiseForm
          onClose={() => setShowForm(false)}
          onSuccess={() => {
            setShowForm(false);
            setPage(1);
          }}
        />
      )}

      {filteredItems.length === 0 ? (
        <div className="py-14 rounded-2xl text-center border border-dashed border-[var(--border-strong)] bg-[var(--surface)] flex flex-col items-center gap-2">
          <p className="font-display text-[22px] text-[var(--fg)]">No matching entries</p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setPage(1);
              }}
              className="mt-1 text-[13px] text-[var(--fg)] underline underline-offset-4 cursor-pointer"
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-10">
            {(activeTab === "all" ? skills.length > 0 : activeTab === "skills") &&
              renderSection("Skills", skills, <Wrench size={16} strokeWidth={1.6} />, true)}

            {(activeTab === "all" ? education.length > 0 : activeTab === "education") &&
              renderSection("Education", education, <GraduationCap size={16} strokeWidth={1.6} />)}

            {(activeTab === "all" ? experience.length > 0 : activeTab === "experience") &&
              renderSection(
                "Work Experience",
                experience,
                <Briefcase size={16} strokeWidth={1.6} />
              )}
          </div>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredItems.length}
            itemLabel={filteredItems.length === 1 ? "entry" : "entries"}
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
          aria-label="Edit expertise entry"
          className="fixed inset-0 bg-black/55 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="rounded-[22px] bg-[var(--surface)] border border-[var(--border-strong)] shadow-2xl w-full max-w-lg p-6 md:p-8 flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-display text-[26px] text-[var(--fg)]">Edit entry</h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-[var(--muted)] hover:text-[var(--fg)] p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {editStatus && (
              <div className="p-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] text-[13px] text-[var(--fg)] flex items-center gap-2">
                {editStatus.includes("success") && <Check size={14} />}
                <span>{editStatus}</span>
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className={LABEL_CLASS}>Category</label>
                <select name="category" defaultValue={editingItem.category} className={INPUT_CLASS}>
                  <option value="skills">Skills</option>
                  <option value="education">Education</option>
                  <option value="experience">Work Experience</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className={LABEL_CLASS}>Title *</label>
                <input name="title" required defaultValue={editingItem.title} className={INPUT_CLASS} />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className={LABEL_CLASS}>Period / Years</label>
                <input
                  name="year"
                  defaultValue={editingItem.year || ""}
                  placeholder="e.g. 2023 — 2027"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className={LABEL_CLASS}>Institution / Subtitle</label>
                <input
                  name="subtitle"
                  defaultValue={editingItem.subtitle || ""}
                  placeholder="e.g. Cor Jesu College"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="flex flex-col gap-2.5 pt-3 border-t border-[var(--border)]">
                <div className="flex items-center justify-between gap-2">
                  <label className={LABEL_CLASS}>
                    Highlights ({editAchievements.length})
                  </label>
                  <button
                    type="button"
                    onClick={() => setEditIsBulkMode(!editIsBulkMode)}
                    className="text-[12px] text-[var(--muted)] hover:text-[var(--fg)] underline underline-offset-4 cursor-pointer"
                  >
                    {editIsBulkMode ? "Single-item mode" : "Multiline text"}
                  </button>
                </div>

                {!editIsBulkMode ? (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editAchievementInput}
                        onChange={(e) => setEditAchievementInput(e.target.value)}
                        onKeyDown={handleAddEditAchievement}
                        placeholder="Add a highlight and press Enter…"
                        className={INPUT_CLASS}
                      />
                      <button
                        type="button"
                        onClick={handleAddEditAchievement}
                        disabled={!editAchievementInput.trim()}
                        className="px-4 py-2.5 rounded-full border border-[var(--border-strong)] text-[12px] text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] disabled:opacity-30 shrink-0 cursor-pointer"
                      >
                        Add
                      </button>
                    </div>

                    {editAchievements.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                        {editAchievements.map((item, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--bg)] border border-[var(--border)] text-[12px] text-[var(--fg)]"
                          >
                            <span>{item}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveEditAchievement(idx)}
                              className="text-[var(--muted)] hover:text-red-600 cursor-pointer"
                            >
                              <X size={11} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <textarea
                    rows={4}
                    value={editAchievements.join("\n")}
                    onChange={(e) => handleEditBulkChange(e.target.value)}
                    placeholder="One highlight per line…"
                    className={`${INPUT_CLASS} resize-y`}
                  />
                )}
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
                  className="px-5 py-2 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[13px] hover:opacity-85 inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {savingEdit && <Loader2 size={14} className="animate-spin" />}
                  <span>{savingEdit ? "Saving…" : "Save changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
