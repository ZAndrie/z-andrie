"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud, CheckCircle2, AlertCircle, Loader2, X } from "lucide-react";
import { uploadCertificateToGitHub } from "./actions";
import { useAdminToast } from "@/components/admin/AdminToast";

const INPUT_CLASS =
  "w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--border-strong)] px-3.5 py-2.5 text-[16px] sm:text-[13px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] focus:ring-2 focus:ring-[var(--fg)]/10 transition-all";
const LABEL_CLASS = "text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] font-medium";

export default function NewCertificateForm({
  onClose,
  onSuccess,
}: {
  onClose?: () => void;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const toast = useAdminToast();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
      setStatusMessage(null);
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
    setPreviewUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setStatusMessage(null);

    try {
      const form = e.currentTarget;
      const formData = new FormData(form);
      const title = (formData.get("title") as string).trim();
      const issuer = (formData.get("issuer") as string).trim();
      const date = (formData.get("date") as string).trim();

      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result.split(",")[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await uploadCertificateToGitHub({
        title,
        issuer,
        date,
        fileName: file.name,
        fileBase64: base64Data,
      });

      if (res.success) {
        setStatusMessage({
          type: "success",
          text: `Saved "${title}".`,
        });
        toast.success("Credential added", `"${title}" has been saved.`);
        handleRemoveFile();
        form.reset();
        router.refresh();
        onSuccess?.();
      } else {
        const errorText = res.error || "Could not save this certificate.";
        setStatusMessage({
          type: "error",
          text: errorText,
        });
        toast.error("Save failed", errorText);
      }
    } catch (err: any) {
      const errorText = err.message || "An unexpected error occurred during upload.";
      setStatusMessage({
        type: "error",
        text: errorText,
      });
      toast.error("Upload failed", errorText);
    } finally {
      setLoading(false);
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
            Add credential
          </h3>
          <p className="text-[13px] text-[var(--muted)] mt-1">
            Upload an image or PDF certificate to add to your credentials gallery.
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="flex flex-col gap-2">
          <label className={LABEL_CLASS}>Document File (Image or PDF) *</label>

          {previewUrl ? (
            <div className="relative h-48 w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] overflow-hidden">
              {file?.type === "application/pdf" || file?.name.toLowerCase().endsWith(".pdf") ? (
                <iframe src={previewUrl} className="w-full h-full object-cover" title="PDF Preview" />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={previewUrl} alt="Preview" className="w-full h-full object-contain p-2" />
              )}
              <button
                type="button"
                onClick={handleRemoveFile}
                className="absolute top-2.5 right-2.5 px-3 py-1 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[11px] hover:opacity-85 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ) : (
            <label className="rounded-xl border border-dashed border-[var(--border-strong)] hover:border-[var(--fg)] bg-[var(--bg)] p-8 flex flex-col items-center justify-center cursor-pointer transition-colors h-48">
              <UploadCloud size={22} strokeWidth={1.5} className="text-[var(--muted)] mb-2" />
              <span className="text-[13px] text-[var(--fg)]">Select certificate file</span>
              <span className="text-[11px] text-[var(--muted)] mt-0.5">
                PNG, JPG, WEBP, or PDF
              </span>
              <input
                ref={fileInputRef}
                type="file"
                required
                accept="image/png,image/jpeg,image/webp,image/jpg,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          )}
        </div>

        <div className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label className={LABEL_CLASS}>Certificate Title *</label>
            <input
              name="title"
              required
              placeholder="e.g. Cisco CyberOps Associate"
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className={LABEL_CLASS}>Issuing Organization *</label>
            <input
              name="issuer"
              required
              placeholder="e.g. Cisco, DICT, Cor Jesu College"
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className={LABEL_CLASS}>Date Issued *</label>
            <input
              name="date"
              required
              placeholder="e.g. 2024 or Oct 2024"
              className={INPUT_CLASS}
            />
          </div>
        </div>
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
          disabled={loading || !file}
          type="submit"
          className="px-6 py-2.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[13px] hover:opacity-85 transition-opacity inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          {loading && <Loader2 size={14} className="animate-spin" />}
          <span>{loading ? "Saving…" : "Save credential"}</span>
        </button>
      </div>
    </form>
  );
}
