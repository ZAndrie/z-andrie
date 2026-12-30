"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createExpertiseItem } from "./actions";
import { CheckCircle2, AlertCircle, Loader2, X, Plus, Trash2 } from "lucide-react";
import { useAdminToast } from "@/components/admin/AdminToast";

const INPUT_CLASS =
  "w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--border-strong)] px-3.5 py-2.5 text-[16px] sm:text-[13px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] focus:ring-2 focus:ring-[var(--fg)]/10 transition-all";
const LABEL_CLASS = "text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] font-medium";

export default function ExpertiseForm({
  onClose,
  onSuccess,
}: {
  onClose?: () => void;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const toast = useAdminToast();
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState<string>("education");
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [achievements, setAchievements] = useState<string[]>([]);
  const [achievementInput, setAchievementInput] = useState("");
  const [isBulkMode, setIsBulkMode] = useState(false);

  const handleAddAchievement = (e?: React.MouseEvent | React.KeyboardEvent) => {
    if (e && "key" in e && e.key !== "Enter") return;
    if (e) e.preventDefault();

    const trimmed = achievementInput.trim();
    if (!trimmed) return;

    if (!achievements.includes(trimmed)) {
      setAchievements((prev) => [...prev, trimmed]);
    }
    setAchievementInput("");
  };

  const handleRemoveAchievement = (index: number) => {
    setAchievements((prev) => prev.filter((_, i) => i !== index));
  };

  const handleBulkChange = (text: string) => {
    const lines = text
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    setAchievements(lines);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage(null);

    const form = e.currentTarget;
    const formData = new FormData(form);

    const title = (formData.get("title") as string).trim();
    const year = (formData.get("year") as string)?.trim() || "";
    const subtitle = (formData.get("subtitle") as string)?.trim() || undefined;

    const finalAchievements = [...achievements];
    if (achievementInput.trim() && !finalAchievements.includes(achievementInput.trim())) {
      finalAchievements.push(achievementInput.trim());
    }

    const desc = finalAchievements.join("\n");

    const res = await createExpertiseItem({
      category,
      title,
      subtitle,
      year,
      desc,
      bullets: finalAchievements,
      achievements: finalAchievements,
      percentage: "100%",
      order: 0,
    });

    setLoading(false);

    if (res.success) {
      setStatusMessage({
        type: "success",
        text: `Saved "${title}".`,
      });
      toast.success("Entry added", `"${title}" has been saved.`);
      form.reset();
      setAchievements([]);
      setAchievementInput("");
      router.refresh();
      onSuccess?.();
    } else {
      const errorText = res.error || "Could not save this entry.";
      setStatusMessage({
        type: "error",
        text: errorText,
      });
      toast.error("Save failed", errorText);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] p-6 md:p-8 flex flex-col gap-5"
    >
      <div className="flex items-start justify-between border-b border-[var(--border)] pb-4">
        <div>
          <h3 className="font-display text-[26px] leading-tight text-[var(--fg)]">
            Add entry
          </h3>
          <p className="text-[13px] text-[var(--muted)] mt-1">
            Add a skill, education milestone, or work experience to your portfolio.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--muted)] hover:text-[var(--fg)] p-1.5 cursor-pointer"
            title="Close form"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {statusMessage && (
        <div
          className={`p-3.5 rounded-xl border text-[13px] flex items-start gap-2.5 ${
            statusMessage.type === "success"
              ? "bg-[var(--bg)] border-[var(--fg)] text-[var(--fg)]"
              : "bg-[var(--bg)] border-red-500/60 text-red-600 dark:text-red-400"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
          ) : (
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
          )}
          <div>{statusMessage.text}</div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="flex flex-col gap-1.5">
          <label className={LABEL_CLASS}>Category *</label>
          <select
            name="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="education">Education</option>
            <option value="experience">Work Experience</option>
            <option value="skills">Skills</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className={LABEL_CLASS}>Title / Program / Role *</label>
          <input
            name="title"
            required
            placeholder={
              category === "education"
                ? "e.g. BS Information Technology"
                : category === "experience"
                ? "e.g. Student Assistant"
                : "e.g. Quality Assurance"
            }
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className={LABEL_CLASS}>Period / Years {category !== "skills" ? "*" : ""}</label>
          <input
            name="year"
            required={category !== "skills"}
            placeholder="e.g. 2023 — 2027"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className={LABEL_CLASS}>
          {category === "education"
            ? "Institution / School"
            : category === "experience"
            ? "Organization / Department"
            : "Core Technologies / Subtitle"}
        </label>
        <input
          name="subtitle"
          placeholder={
            category === "education"
              ? "e.g. Cor Jesu College"
              : category === "experience"
              ? "e.g. IT Department, Cor Jesu College"
              : "e.g. React, Next.js, TypeScript"
          }
          className={INPUT_CLASS}
        />
      </div>

      {/* Achievements & Highlights */}
      <div className="flex flex-col gap-3 pt-4 border-t border-[var(--border)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label className={LABEL_CLASS}>Highlights &amp; Achievements</label>
            <span className="font-mono text-[11px] text-[var(--muted)]">
              ({achievements.length})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsBulkMode(!isBulkMode)}
            className="text-[12px] text-[var(--muted)] hover:text-[var(--fg)] underline underline-offset-4 cursor-pointer"
          >
            {isBulkMode ? "Single-item mode" : "Multiline text mode"}
          </button>
        </div>

        {!isBulkMode ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={achievementInput}
                onChange={(e) => setAchievementInput(e.target.value)}
                onKeyDown={handleAddAchievement}
                placeholder="Type an achievement or highlight and press Enter…"
                className={INPUT_CLASS}
              />
              <button
                type="button"
                onClick={handleAddAchievement}
                disabled={!achievementInput.trim()}
                className="px-4 py-2.5 rounded-full border border-[var(--border-strong)] text-[12px] text-[var(--fg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-fg)] transition-colors inline-flex items-center gap-1.5 disabled:opacity-30 shrink-0 cursor-pointer"
              >
                <Plus size={13} />
                <span>Add</span>
              </button>
            </div>

            {achievements.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {achievements.map((item, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--bg)] border border-[var(--border)] text-[12px] text-[var(--fg)]"
                  >
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveAchievement(idx)}
                      className="text-[var(--muted)] hover:text-red-600 cursor-pointer"
                      title="Remove item"
                    >
                      <Trash2 size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          <textarea
            rows={4}
            value={achievements.join("\n")}
            onChange={(e) => handleBulkChange(e.target.value)}
            placeholder="One achievement or highlight per line…"
            className={`${INPUT_CLASS} resize-y`}
          />
        )}
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border)]">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full border border-[var(--border)] text-[13px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          disabled={loading}
          type="submit"
          className="px-6 py-2.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[13px] hover:opacity-85 transition-opacity inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          {loading && <Loader2 size={14} className="animate-spin" />}
          <span>{loading ? "Saving…" : "Save entry"}</span>
        </button>
      </div>
    </form>
  );
}
