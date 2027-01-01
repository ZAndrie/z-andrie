"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud, CheckCircle2, AlertCircle, Loader2, X, EyeOff } from "lucide-react";
import { createProject } from "./actions";
import { useAdminToast } from "@/components/admin/AdminToast";

const INPUT_CLASS =
  "w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--border-strong)] px-3.5 py-2.5 text-[16px] sm:text-[13px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] focus:ring-2 focus:ring-[var(--fg)]/10 transition-all";
const LABEL_CLASS = "text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] font-medium";

export default function ProjectForm({
  onSuccess,
  onClose,
}: {
  onSuccess?: () => void;
  onClose?: () => void;
}) {
  const router = useRouter();
  const toast = useAdminToast();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [imageUrlInput, setImageUrlInput] = useState<string>("");
  const [ownership, setOwnership] = useState<"owner" | "collaborator">("owner");
  const [hidden, setHidden] = useState<boolean>(false);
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
      setImageUrlInput("");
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
    setLoading(true);
    setStatusMessage(null);

    try {
      const form = e.currentTarget;
      const formData = new FormData(form);
      const title = (formData.get("title") as string).trim();
      const category = (formData.get("category") as string).trim();
      const subtitle = (formData.get("subtitle") as string).trim();
      const position = ((formData.get("position") as string) || "").trim();
      const projectUrl = (formData.get("projectUrl") as string).trim();
      const githubUrl = (formData.get("githubUrl") as string).trim();

      let fileBase64: string | undefined = undefined;
      let fileName: string | undefined = undefined;

      if (file) {
        fileBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            resolve(result.split(",")[1]);
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        fileName = file.name;
      }

      const res = await createProject({
        title,
        category,
        subtitle,
        ownership,
        position: position || undefined,
        projectUrl: projectUrl || undefined,
        githubUrl: githubUrl || undefined,
        imageUrl: imageUrlInput || undefined,
        fileBase64,
        fileName,
        hidden,
      });

      if (res.success) {
        setStatusMessage({
          type: "success",
          text: "Project saved.",
        });
        toast.success("Project added", `"${title}" has been saved to your portfolio.`);
        setFile(null);
        setPreviewUrl("");
        setImageUrlInput("");
        setOwnership("owner");
        form.reset();
        router.refresh();
        onSuccess?.();
      } else {
        const errorText = res.error || "Could not save this project.";
        setStatusMessage({
          type: "error",
          text: errorText,
        });
        toast.error("Save failed", errorText);
      }
    } catch (err: any) {
      const errorText = err.message || "An unexpected error occurred.";
      setStatusMessage({
        type: "error",
        text: errorText,
      });
      toast.error("Save failed", errorText);
    } finally {
      setLoading(false);
    }
  };

  const effectiveImage = previewUrl || imageUrlInput;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] p-6 md:p-8 flex flex-col gap-5"
    >
      <div className="flex items-start justify-between border-b border-[var(--border)] pb-4">
        <div>
          <h3 className="font-display text-[26px] leading-tight text-[var(--fg)]">
            Add project
          </h3>
          <p className="text-[13px] text-[var(--muted)] mt-1">
            Add a new project to showcase on your portfolio.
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
          <label className={LABEL_CLASS}>Cover Image</label>

          {effectiveImage ? (
            <div className="relative h-44 w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={effectiveImage} alt="Cover preview" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => {
                  handleRemoveFile();
                  setImageUrlInput("");
                }}
                className="absolute top-2.5 right-2.5 px-3 py-1 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[11px] hover:opacity-85 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <label className="rounded-xl border border-dashed border-[var(--border-strong)] hover:border-[var(--fg)] bg-[var(--bg)] p-6 flex flex-col items-center justify-center cursor-pointer transition-colors">
                <UploadCloud size={20} strokeWidth={1.5} className="text-[var(--muted)] mb-2" />
                <span className="text-[13px] text-[var(--fg)]">Choose cover image</span>
                <span className="text-[11px] text-[var(--muted)] mt-0.5">PNG, JPG, or WEBP</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/jpg"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => {
                  setImageUrlInput(e.target.value);
                  if (file) handleRemoveFile();
                }}
                placeholder="Or paste an image URL (https://…)"
                className={INPUT_CLASS}
              />
            </div>
          )}

          <label
            htmlFor="hide-checkbox"
            className="mt-2 p-3.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] flex items-center justify-between cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-[12px] text-[var(--fg)]">
              <EyeOff size={14} className="text-[var(--muted)]" />
              <span>Hide from public portfolio</span>
            </span>
            <input
              id="hide-checkbox"
              type="checkbox"
              checked={hidden}
              onChange={(e) => setHidden(e.target.checked)}
              className="w-4 h-4 accent-[var(--fg)] cursor-pointer"
            />
          </label>
        </div>

        <div className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label className={LABEL_CLASS}>Project Title *</label>
            <input
              name="title"
              required
              placeholder="e.g. Modern E-Commerce Platform"
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className={LABEL_CLASS}>Category / Stack *</label>
            <input
              name="category"
              required
              placeholder="e.g. Next.js / TypeScript"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Role Type</label>
              <div
                role="radiogroup"
                aria-label="Project role type"
                className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--bg)] border border-[var(--border)]"
              >
                {(
                  [
                    { id: "owner", label: "Owner" },
                    { id: "collaborator", label: "Collaborator" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={ownership === opt.id}
                    onClick={() => setOwnership(opt.id)}
                    className={`py-2 px-3 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                      ownership === opt.id
                        ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)]"
                        : "text-[var(--muted)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Position</label>
              <input
                name="position"
                placeholder="e.g. Frontend Dev, QA, UI/UX"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className={LABEL_CLASS}>Summary *</label>
            <textarea
              name="subtitle"
              required
              rows={2}
              placeholder="Concise description of what this build does…"
              className={`${INPUT_CLASS} resize-none`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Live URL</label>
              <input name="projectUrl" type="url" placeholder="https://…" className={INPUT_CLASS} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>GitHub URL</label>
              <input
                name="githubUrl"
                type="url"
                placeholder="https://github.com/…"
                className={INPUT_CLASS}
              />
            </div>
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
          disabled={loading}
          type="submit"
          className="px-6 py-2.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[13px] hover:opacity-85 transition-opacity inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          {loading && <Loader2 size={14} className="animate-spin" />}
          <span>{loading ? "Saving…" : "Save project"}</span>
        </button>
      </div>
    </form>
  );
}
