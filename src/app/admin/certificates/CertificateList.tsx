"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { deleteCertificateFromGitHub } from "./actions";
import {
  ExternalLink,
  Trash2,
  Loader2,
  Award,
  Search,
  X,
  List,
  LayoutGrid,
  Plus,
  FileText,
  Pencil,
} from "lucide-react";
import NewCertificateForm from "./NewCertificateForm";
import Pagination from "@/components/ui/Pagination";
import { useAdminToast } from "@/components/admin/AdminToast";

const ITEMS_PER_PAGE = 24;

export default function CertificateList({ certificates }: { certificates: any[] }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredCerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return certificates;
    return certificates.filter(
      (c) =>
        c.title?.toLowerCase().includes(q) ||
        c.issuer?.toLowerCase().includes(q) ||
        c.date?.toLowerCase().includes(q)
    );
  }, [certificates, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredCerts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedCerts = filteredCerts.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const handleDelete = async (id: string, title?: string) => {
    if (!confirm(`Delete ${title ? `"${title}"` : "this certificate"}?`)) return;
    setDeletingId(id);
    const res = await deleteCertificateFromGitHub(id);
    setDeletingId(null);
    if (res.success) {
      toast.success(
        "Credential deleted",
        title ? `Deleted "${title}".` : "The credential has been removed."
      );
      router.refresh();
    } else {
      toast.error("Delete failed", res.error || "Could not delete this certificate.");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-5 border-b border-[var(--border)]">
        <div className="relative flex-1 w-full sm:max-w-sm">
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
            placeholder="Search credentials…"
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

        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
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
            onClick={() => setShowForm(!showForm)}
            className={`px-5 py-2 rounded-full text-[13px] inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              showForm
                ? "border border-[var(--border-strong)] text-[var(--fg)]"
                : "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] hover:opacity-85"
            }`}
          >
            {showForm ? <X size={14} /> : <Plus size={14} />}
            <span>{showForm ? "Close" : "Add credential"}</span>
          </button>
        </div>
      </div>

      {showForm && (
        <NewCertificateForm
          onClose={() => setShowForm(false)}
          onSuccess={() => {
            setShowForm(false);
            setPage(1);
          }}
        />
      )}

      {viewMode === "table" ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--card-shadow)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                  <th className="py-3.5 px-4">Preview</th>
                  <th className="py-3.5 px-4">Title</th>
                  <th className="py-3.5 px-4">Issuer</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] text-[13px]">
                {paginatedCerts.map((c) => (
                  <tr key={c.id} className="hover:bg-[var(--bg-elevated)]/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="w-14 h-10 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border)] overflow-hidden shrink-0">
                        {c.imageUrl?.includes("type=pdf") ? (
                          <div className="w-full h-full flex items-center justify-center text-[var(--muted)]">
                            <FileText size={16} />
                          </div>
                        ) : (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={c.imageUrl} alt={c.title} className="w-full h-full object-cover" />
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-display text-[19px] leading-snug text-[var(--fg)] line-clamp-1">
                        {c.title}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[var(--muted)]">{c.issuer}</td>
                    <td className="py-3.5 px-4 font-mono text-[12px] text-[var(--muted)]">
                      {c.date}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <a
                          href={
                            c.repoUrl ||
                            "https://github.com/ZAndrie/portfolio-contents/tree/main/certificates"
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                          title="Open in GitHub"
                        >
                          <ExternalLink size={14} />
                        </a>
                        <Link
                          href={`/admin/certificates/${c.id}`}
                          className="p-2 text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                          title="Edit credential"
                        >
                          <Pencil size={14} />
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === c.id}
                          onClick={() => handleDelete(c.id, c.title)}
                          className="p-2 text-[var(--muted)] hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-50 cursor-pointer"
                          title="Delete credential"
                        >
                          {deletingId === c.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {paginatedCerts.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--card-shadow)] p-5 flex flex-col gap-4 transition-colors"
            >
              <div className="w-full h-40 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)] overflow-hidden relative">
                {c.imageUrl?.includes("type=pdf") ? (
                  <iframe
                    src={`${c.imageUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                    className="w-full h-full object-cover pointer-events-none"
                    title="PDF"
                  />
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={c.imageUrl} alt={c.title} className="w-full h-full object-cover" />
                )}
              </div>

              <div className="flex flex-col flex-1">
                <span className="text-[12px] text-[var(--muted)]">{c.issuer}</span>
                <h4 className="font-display text-[21px] leading-snug text-[var(--fg)] mt-1 line-clamp-2">
                  {c.title}
                </h4>
                <p className="font-mono text-[11px] text-[var(--muted)] mt-2">{c.date}</p>
              </div>

              <div className="flex items-center justify-between pt-3.5 border-t border-[var(--border)]">
                <a
                  href={
                    c.repoUrl ||
                    "https://github.com/ZAndrie/portfolio-contents/tree/main/certificates"
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[12px] text-[var(--muted)] hover:text-[var(--fg)]"
                >
                  <span>GitHub</span>
                  <ExternalLink size={11} />
                </a>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/certificates/${c.id}`}
                    className="px-3 py-1 rounded-full border border-[var(--border)] hover:border-[var(--fg)] text-[12px] text-[var(--fg)] transition-colors"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={deletingId === c.id}
                    onClick={() => handleDelete(c.id, c.title)}
                    className="p-1.5 text-[var(--muted)] hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-50 cursor-pointer"
                    title="Delete"
                  >
                    {deletingId === c.id ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Trash2 size={13} />
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {filteredCerts.length > 0 && (
        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filteredCerts.length}
          itemLabel={filteredCerts.length === 1 ? "credential" : "credentials"}
          onPageChange={setPage}
          compact
        />
      )}

      {filteredCerts.length === 0 && (
        <div className="py-14 rounded-2xl text-center border border-dashed border-[var(--border-strong)] bg-[var(--surface)] flex flex-col items-center gap-2">
          <Award size={22} strokeWidth={1.5} className="text-[var(--muted)]" />
          <p className="font-display text-[22px] text-[var(--fg)]">No matching credentials</p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="mt-1 text-[13px] text-[var(--fg)] underline underline-offset-4 cursor-pointer"
            >
              Clear search
            </button>
          )}
        </div>
      )}
    </div>
  );
}
