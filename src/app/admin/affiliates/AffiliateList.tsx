"use client";

import { useState } from "react";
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
  GitBranch,
  PlusCircle,
} from "lucide-react";
import AffiliateForm from "./AffiliateForm";

export default function AffiliateList({ items = [] }: { items?: GitHubAffiliateItem[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "active" | "former">("all");
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<GitHubAffiliateItem | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editStatus, setEditStatus] = useState<string | null>(null);

  const handleDelete = async (id: string, label: string) => {
    if (!confirm(`Delete "${label}" from ZAndrie/portfolio-contents?`)) return;
    setDeletingId(id);
    await deleteAffiliateItem(id);
    setDeletingId(null);
    router.refresh();
  };

  const handleSaveEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingItem) return;

    setSavingEdit(true);
    setEditStatus(null);

    const formData = new FormData(e.currentTarget);
    const res = await updateAffiliateItem(editingItem.id, {
      position: (formData.get("position") as string).trim(),
      organization: (formData.get("organization") as string).trim(),
      period: (formData.get("period") as string).trim(),
      status: (formData.get("status") as string)?.trim() || "Active",
      location: (formData.get("location") as string)?.trim() || "",
      url: (formData.get("url") as string)?.trim() || "",
      description: (formData.get("description") as string)?.trim() || "",
    });

    setSavingEdit(false);

    if (res.success) {
      setEditStatus("Updated on GitHub!");
      setTimeout(() => {
        setEditingItem(null);
        setEditStatus(null);
        router.refresh();
      }, 500);
    } else {
      setEditStatus(res.error || "Failed to update affiliation.");
    }
  };

  const filteredItems = items.filter((item) => {
    if (filter === "all") return true;
    const isFormer = (item.status || "").toLowerCase() === "former";
    return filter === "former" ? isFormer : !isFormer;
  });

  return (
    <div className="flex flex-col gap-6 font-mono">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0e0e12]/90 border border-white/10 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "active", "former"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-[11px] uppercase tracking-[1.5px] transition-colors cursor-pointer ${
                filter === tab
                  ? "bg-white text-black font-bold"
                  : "bg-white/5 text-gray-400 hover:text-white border border-white/10"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <a
            href="https://github.com/ZAndrie/portfolio-contents/tree/main/affiliates"
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-gray-300 flex items-center gap-1.5 transition-colors"
          >
            <GitBranch size={13} />
            <span>GITHUB FOLDER</span>
            <ExternalLink size={12} />
          </a>

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="px-4 py-2 rounded-lg bg-white text-black hover:bg-gray-200 font-bold text-[11px] uppercase tracking-[1.5px] flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <PlusCircle size={14} />
            <span>{showForm ? "HIDE FORM" : "ADD AFFILIATION"}</span>
          </button>
        </div>
      </div>

      {/* Create Form */}
      {showForm && (
        <AffiliateForm
          onClose={() => setShowForm(false)}
          onSuccess={() => setShowForm(false)}
        />
      )}

      {/* Empty State */}
      {filteredItems.length === 0 ? (
        <div className="bg-[#0e0e12]/80 border border-dashed border-white/15 rounded-2xl p-10 text-center flex flex-col items-center gap-3">
          <Users size={28} className="text-gray-500" />
          <h3 className="font-stencil text-xl text-white uppercase tracking-wider">
            NO AFFILIATIONS COMMITTED YET
          </h3>
          <p className="text-xs text-gray-400 max-w-md leading-relaxed">
            Click <strong className="text-white">ADD AFFILIATION</strong> above to publish your
            first role. This automatically creates{" "}
            <code className="text-white bg-black/50 px-1.5 py-0.5 rounded">
              affiliates/affiliates.json
            </code>{" "}
            inside <code className="text-white bg-black/50 px-1.5 py-0.5 rounded">ZAndrie/portfolio-contents</code>.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredItems.map((item, idx) => (
            <div
              key={item.id || idx}
              className="bg-[#0e0e12]/90 border border-white/10 hover:border-white/25 rounded-xl p-5 flex flex-col md:flex-row md:items-start justify-between gap-4 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[1.5px] text-gray-400 mb-1.5">
                  <span className="px-2 py-0.5 rounded bg-white/10 text-white">
                    {item.status || "Active"}
                  </span>
                  <span>{item.period}</span>
                  {item.location && <span>· {item.location}</span>}
                </div>

                <h4 className="font-stencil text-xl text-white tracking-wide">
                  {item.position}
                </h4>
                <p className="text-xs text-gray-300 mt-0.5">{item.organization}</p>

                {item.description && (
                  <p className="text-xs text-gray-400 mt-2.5 leading-relaxed max-w-2xl">
                    {item.description}
                  </p>
                )}

                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 mt-2 text-[11px] text-gray-300 hover:text-white underline underline-offset-4"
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
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-gray-300 hover:text-white transition-colors cursor-pointer"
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
                  className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 hover:text-red-300 transition-colors disabled:opacity-50 cursor-pointer"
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
      )}

      {/* Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-xl bg-[#0e0e12] border border-white/15 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-stencil text-xl text-white uppercase tracking-wider">
                EDIT AFFILIATION
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-gray-400 hover:text-white p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {editStatus && (
              <p className="text-xs px-3 py-2 rounded-lg bg-white/10 text-white">{editStatus}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase tracking-[1.5px] text-gray-400">
                  Position *
                </label>
                <input
                  name="position"
                  required
                  defaultValue={editingItem.position}
                  className="bg-black/50 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase tracking-[1.5px] text-gray-400">
                  Organization *
                </label>
                <input
                  name="organization"
                  required
                  defaultValue={editingItem.organization}
                  className="bg-black/50 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-white/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase tracking-[1.5px] text-gray-400">
                  Period *
                </label>
                <input
                  name="period"
                  required
                  defaultValue={editingItem.period}
                  className="bg-black/50 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase tracking-[1.5px] text-gray-400">
                  Status
                </label>
                <select
                  name="status"
                  defaultValue={editingItem.status || "Active"}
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
                <label className="text-[10px] uppercase tracking-[1.5px] text-gray-400">
                  Location
                </label>
                <input
                  name="location"
                  defaultValue={editingItem.location || ""}
                  className="bg-black/50 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-white/40"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase tracking-[1.5px] text-gray-400">
                Website / URL
              </label>
              <input
                name="url"
                type="url"
                defaultValue={editingItem.url || ""}
                className="bg-black/50 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-white/40"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase tracking-[1.5px] text-gray-400">
                Description
              </label>
              <textarea
                name="description"
                rows={3}
                defaultValue={editingItem.description || ""}
                className="bg-black/50 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-white/40 resize-y"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded-lg border border-white/10 text-xs text-gray-400 hover:text-white cursor-pointer"
              >
                CANCEL
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 rounded-lg bg-white text-black hover:bg-gray-200 font-bold text-xs uppercase tracking-[1.5px] flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {savingEdit ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                <span>{savingEdit ? "SAVING..." : "SAVE TO GITHUB"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
