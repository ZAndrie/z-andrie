"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createAffiliateItem } from "./actions";
import { CheckCircle2, AlertCircle, Loader2, PlusCircle, X } from "lucide-react";

export default function AffiliateForm({
  onClose,
  onSuccess,
}: {
  onClose?: () => void;
  onSuccess?: () => void;
}) {
  const router = useRouter();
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
        text: `Committed "${position} — ${organization}" directly to affiliates/affiliates.json on GitHub!`,
      });
      form.reset();
      router.refresh();
      onSuccess?.();
    } else {
      setStatusMessage({
        type: "error",
        text: res.error || "Failed to commit affiliation to GitHub.",
      });
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#0e0e12]/95 border border-white/10 rounded-2xl p-6 md:p-8 shadow-2xl flex flex-col gap-5 font-mono relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-24 h-24 bg-[var(--color-primary)]/10 rounded-bl-3xl pointer-events-none" />

      <div className="flex items-start justify-between border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2 text-[9px] uppercase tracking-[2px] text-gray-500 mb-1">
            <PlusCircle size={13} className="text-[var(--color-primary)]" />
            <span>DISPATCH // NEW_AFFILIATION_ENTRY</span>
          </div>
          <h3 className="font-stencil text-2xl text-white uppercase tracking-wider">
            ADD POSITION / AFFILIATION
          </h3>
          <p className="text-[11px] text-gray-400 font-light mt-0.5">
            Synced directly to{" "}
            <code className="text-white bg-black/40 px-1 py-0.5 rounded">
              affiliates/affiliates.json
            </code>{" "}
            in{" "}
            <code className="text-white bg-black/40 px-1 py-0.5 rounded">
              ZAndrie/portfolio-contents
            </code>
            .
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
            title="Close Form"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {statusMessage && (
        <div
          className={`p-3 rounded-lg text-[11px] leading-relaxed flex items-start gap-2.5 ${
            statusMessage.type === "success"
              ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/30"
              : "bg-red-500/10 text-red-300 border border-red-500/30"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
          )}
          <div>{statusMessage.text}</div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] uppercase tracking-[2px] text-gray-400 font-bold">
            Position / Role *
          </label>
          <input
            name="position"
            required
            placeholder="e.g. Vice President, Technical Officer, Member"
            className="bg-black/50 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-white/40"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] uppercase tracking-[2px] text-gray-400 font-bold">
            Organization / Affiliation *
          </label>
          <input
            name="organization"
            required
            placeholder="e.g. Cor Jesu College — IT Society"
            className="bg-black/50 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-white/40"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] uppercase tracking-[2px] text-gray-400 font-bold">
            Period / Tenure *
          </label>
          <input
            name="period"
            required
            placeholder="e.g. 2024 — Present"
            className="bg-black/50 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-white/40"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] uppercase tracking-[2px] text-gray-400 font-bold">
            Status
          </label>
          <select
            name="status"
            defaultValue="Active"
            className="bg-black/50 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-white/40"
          >
            <option value="Active" className="bg-[#0e0e12]">
              Active
            </option>
            <option value="Officer" className="bg-[#0e0e12]">
              Officer
            </option>
            <option value="Appointed" className="bg-[#0e0e12]">
              Appointed
            </option>
            <option value="Member" className="bg-[#0e0e12]">
              Member
            </option>
            <option value="Former" className="bg-[#0e0e12]">
              Former
            </option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] uppercase tracking-[2px] text-gray-400 font-bold">
            Location (Optional)
          </label>
          <input
            name="location"
            placeholder="e.g. Digos City, Philippines"
            className="bg-black/50 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-white/40"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[10px] uppercase tracking-[2px] text-gray-400 font-bold">
          Organization Website / Link (Optional)
        </label>
        <input
          name="url"
          type="url"
          placeholder="https://..."
          className="bg-black/50 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-white/40"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[10px] uppercase tracking-[2px] text-gray-400 font-bold">
          Role Summary / Responsibilities (Optional)
        </label>
        <textarea
          name="description"
          rows={3}
          placeholder="Briefly describe your role, contributions, or scope within this organization..."
          className="bg-black/50 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-white/40 resize-y"
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg border border-white/10 text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            CANCEL
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 rounded-lg bg-white text-black hover:bg-gray-200 font-bold text-xs uppercase tracking-[2px] flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <PlusCircle size={14} />}
          <span>{loading ? "COMMITTING..." : "COMMIT TO GITHUB"}</span>
        </button>
      </div>
    </form>
  );
}
