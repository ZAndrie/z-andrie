"use client";

import { useState } from "react";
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
  ExternalLink,
  GitBranch,
  Plus,
} from "lucide-react";
import ExpertiseForm from "./ExpertiseForm";

const INPUT_CLASS =
  "w-full bg-[var(--bg)] border border-[var(--border)] px-3.5 py-2.5 text-[13px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] transition-colors";
const LABEL_CLASS = "text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] font-medium";

export default function ExpertiseList({ items = [] }: { items?: any[] }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"all" | "skills" | "education" | "experience">("all");
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editStatus, setEditStatus] = useState<string | null>(null);

  const [editAchievements, setEditAchievements] = useState<string[]>([]);
  const [editAchievementInput, setEditAchievementInput] = useState("");
  const [editIsBulkMode, setEditIsBulkMode] = useState(false);

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}" from GitHub repository?`)) return;
    setDeletingId(id);
    await deleteExpertiseItem(id);
    setDeletingId(null);
    router.refresh();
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
      setEditStatus("Updated successfully.");
      setTimeout(() => {
        setEditingItem(null);
        setEditStatus(null);
        router.refresh();
      }, 500);
    } else {
      setEditStatus(res.error || "Failed to update item on GitHub.");
    }
  };

  const skills = items.filter((i) => i.category === "skills");
  const education = items.filter((i) => i.category === "education");
  const experience = items.filter((i) => i.category === "experience");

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
          <div className="col-span-full text-[13px] text-[var(--muted)] py-6 px-5 border border-dashed border-[var(--border)]">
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
                className="border border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--bg)] p-5 flex flex-col justify-between gap-4 transition-colors"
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
                        className="text-[12px] text-[var(--fg)]/85 bg-[var(--bg-elevated)] border border-[var(--border)] px-2.5 py-1"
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
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[var(--border)]">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: `All (${items.length})` },
            { id: "skills", label: `Skills (${skills.length})` },
            { id: "education", label: `Education (${education.length})` },
            { id: "experience", label: `Experience (${experience.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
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

        <div className="flex items-center gap-2.5">
          <a
            href="https://github.com/ZAndrie/portfolio-contents/tree/main/expertise"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 rounded-full border border-[var(--border)] hover:border-[var(--border-strong)] text-[12px] text-[var(--muted)] hover:text-[var(--fg)] inline-flex items-center gap-1.5 transition-colors"
          >
            <GitBranch size={13} />
            <span>GitHub folder</span>
            <ExternalLink size={11} />
          </a>

          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className={`px-5 py-2 rounded-full text-[13px] inline-flex items-center gap-1.5 transition-all cursor-pointer ${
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
        <ExpertiseForm onClose={() => setShowForm(false)} onSuccess={() => setShowForm(false)} />
      )}

      <div className="flex flex-col gap-10">
        {(activeTab === "all" || activeTab === "skills") &&
          renderSection("Skills & Pillars", skills, <Wrench size={16} strokeWidth={1.6} />, true)}

        {(activeTab === "all" || activeTab === "education") &&
          renderSection("Education", education, <GraduationCap size={16} strokeWidth={1.6} />)}

        {(activeTab === "all" || activeTab === "experience") &&
          renderSection("Work Experience", experience, <Briefcase size={16} strokeWidth={1.6} />)}
      </div>

      {/* Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--bg)] border border-[var(--border-strong)] shadow-2xl w-full max-w-lg p-6 md:p-8 flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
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
              <div className="p-3 border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[13px] text-[var(--fg)] flex items-center gap-2">
                {editStatus.includes("success") && <Check size={14} />}
                <span>{editStatus}</span>
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className={LABEL_CLASS}>Category</label>
                <select name="category" defaultValue={editingItem.category} className={INPUT_CLASS}>
                  <option value="skills">Skills &amp; Pillars</option>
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
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--bg-elevated)] border border-[var(--border)] text-[12px] text-[var(--fg)]"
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
