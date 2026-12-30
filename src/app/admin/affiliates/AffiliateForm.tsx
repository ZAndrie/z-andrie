"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createAffiliateItem } from "./actions";
import { CheckCircle2, AlertCircle, Loader2, X } from "lucide-react";
import { useAdminToast } from "@/components/admin/AdminToast";

const INPUT_CLASS =
  "w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--border-strong)] px-3.5 py-2.5 text-[16px] sm:text-[13px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] focus:ring-2 focus:ring-[var(--fg)]/10 transition-all";
const LABEL_CLASS = "text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] font-medium";

export default function AffiliateForm({
  onClose,
  onSuccess,
}: {
  onClose?: () => void;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const toast = useAdminToast();
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage(null);

    const form = e.currentTarget;
    const formData = new FormData(form);

    const organization = (formData.get("organization") as string).trim();
    const position = (formData.get("position") as string).trim();
    const period = (formData.get("period") as string).trim();
    const status = (formData.get("status") as string)?.trim() || "Active";
    const location = (formData.get("location") as string)?.trim() || "";
    const url = (formData.get("url") as string)?.trim() || "";
    const description = (formData.get("description") as string)?.trim() || "";

    const res = await createAffiliateItem({
      organization,
      position,
      period,
      status,
      location,
      url,
      description,
    });

    setLoading(false);

    if (res.success) {
      setStatusMessage({
        type: "success",
        text: `Saved "${position} — ${organization}".`,
      });
      toast.success("Affiliation added", `Saved "${position} — ${organization}".`);
      form.reset();
      router.refresh();
      onSuccess?.();
    } else {
      const errorText = res.error || "Could not save this affiliation.";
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
            Add position or affiliation
          </h3>
          <p className="text-[13px] text-[var(--muted)] mt-1">
            Add an organization, leadership role, or membership to your portfolio.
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label className={LABEL_CLASS}>Position / Role *</label>
          <input
            name="position"
            required
            placeholder="e.g. Vice President, Technical Officer, Member"
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className={LABEL_CLASS}>Organization / Affiliation *</label>
          <input
            name="organization"
            required
            placeholder="e.g. Cor Jesu College — IT Society"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="flex flex-col gap-1.5">
          <label className={LABEL_CLASS}>Period / Tenure *</label>
          <input
            name="period"
            required
            placeholder="e.g. 2024 — Present"
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className={LABEL_CLASS}>Status</label>
          <select name="status" defaultValue="Active" className={INPUT_CLASS}>
            <option value="Active">Active</option>
            <option value="Officer">Officer</option>
            <option value="Appointed">Appointed</option>
            <option value="Member">Member</option>
            <option value="Former">Former</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className={LABEL_CLASS}>Location (Optional)</label>
          <input
            name="location"
            placeholder="e.g. Digos City, Philippines"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className={LABEL_CLASS}>Organization Website (Optional)</label>
        <input name="url" type="url" placeholder="https://..." className={INPUT_CLASS} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className={LABEL_CLASS}>Role Summary (Optional)</label>
        <textarea
          name="description"
          rows={3}
          placeholder="Briefly describe your role, contributions, or scope within this organization…"
          className={`${INPUT_CLASS} resize-y`}
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border)]">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full border border-[var(--border)] text-[13px] text-[var(--muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[13px] hover:opacity-85 transition-opacity inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          {loading && <Loader2 size={14} className="animate-spin" />}
          <span>{loading ? "Saving…" : "Save affiliation"}</span>
        </button>
      </div>
    </form>
  );
}
