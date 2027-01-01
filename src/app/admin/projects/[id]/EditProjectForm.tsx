"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud, CheckCircle2, AlertCircle, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import { updateProject, deleteProject } from "../actions";
import { GitHubProject } from "@/lib/github";
import { useAdminToast } from "@/components/admin/AdminToast";

const INPUT_CLASS =
  "w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--border-strong)] px-3.5 py-2.5 text-[16px] sm:text-[13px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] focus:ring-2 focus:ring-[var(--fg)]/10 transition-all";
const LABEL_CLASS = "text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] font-medium";

export default function EditProjectForm({
  project,
  backHref = "/admin/projects",
}: {
  project: GitHubProject;
  backHref?: string;
}) {
  const router = useRouter();
  const toast = useAdminToast();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [imageUrlInput, setImageUrlInput] = useState<string>(project.imageUrl || "");
  const [ownership, setOwnership] = useState<"owner" | "collaborator">(
    project.ownership === "collaborator" ? "collaborator" : "owner"
  );
  const [hidden, setHidden] = useState<boolean>(Boolean(project.hidden));
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDelete = async () => {
    const isSynced = project.id.startsWith("gh-");
    const msg = isSynced
      ? `Remove "${project.title}" from your public portfolio? (Your GitHub repository itself will remain untouched.)`
      : `Permanently delete custom project "${project.title}"?`;
    if (!confirm(msg)) return;

    setDeleting(true);
    setStatusMessage(null);
    const res = await deleteProject(project.id, { title: project.title });
    setDeleting(false);

    if (res.success) {
      toast.success(
        isSynced ? "Removed from portfolio" : "Project deleted",
        res.message || `"${project.title}" has been removed.`
      );
      router.push(backHref);
      router.refresh();
    } else {
      const errorText = res.error || "Could not delete project.";
      setStatusMessage({
        type: "error",
        text: errorText,
      });
      toast.error("Could not remove project", errorText);
    }
  };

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
    setLoading(true);
    setStatusMessage(null);

    try {
      const formData = new FormData(e.currentTarget);
      const title = (formData.get("title") as string).trim();
      const category = (formData.get("category") as string).trim();
      const subtitle = (formData.get("subtitle") as string).trim();
      const position = ((formData.get("position") as string) || "").trim();
      const projectUrl = (formData.get("projectUrl") as string).trim();
      const githubUrl = (formData.get("githubUrl") as string).trim();
      const orderRaw = (formData.get("order") as string)?.trim();
      const parsedOrder = orderRaw ? Number.parseInt(orderRaw, 10) : undefined;
      const order = Number.isFinite(parsedOrder) ? parsedOrder : undefined;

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

      const res = await updateProject(project.id, {
        title,
        category,
        subtitle,
        ownership,
        position,
        projectUrl: projectUrl || undefined,
        githubUrl: githubUrl || undefined,
        imageUrl: imageUrlInput || undefined,
        fileBase64,
        fileName,
        order,
        hidden,
      });

      if (res.success) {
        setStatusMessage({
          type: "success",
          text: "Project changes saved.",
        });
        toast.success("Project saved", `Changes to "${title}" have been saved.`);
        setFile(null);
        setPreviewUrl("");
        router.refresh();
      } else {
        const errorText = res.error || "Could not save changes.";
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

  const displayImage = previewUrl || imageUrlInput;

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full mx-auto rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] p-6 md:p-8 flex flex-col gap-6"
    >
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Column: Cover Media & Visibility */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label className={LABEL_CLASS}>Cover Image</label>

            {displayImage ? (
              <div className="relative aspect-[16/10] w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={displayImage} alt="Cover preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    handleRemoveFile();
                    setImageUrlInput("");
                  }}
                  className="absolute top-3 right-3 px-3.5 py-1.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[11px] hover:opacity-85 cursor-pointer"
                >
                  Change image
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <label className="rounded-xl border border-dashed border-[var(--border-strong)] hover:border-[var(--fg)] bg-[var(--bg)] p-7 flex flex-col items-center justify-center cursor-pointer transition-colors">
                  <UploadCloud size={22} strokeWidth={1.5} className="text-[var(--muted)] mb-2" />
                  <span className="text-[13px] text-[var(--fg)]">Upload replacement cover</span>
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
          </div>

          <div className="p-4 rounded-xl bg-[var(--bg)] border border-[var(--border)] flex items-center justify-between gap-4">
            <div>
              <p className="text-[13px] font-medium text-[var(--fg)]">Public visibility</p>
              <p className="text-[12px] text-[var(--muted)]">
                {hidden
                  ? "Currently hidden from the public portfolio."
                  : "Visible in the Selected Works section."}
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-[12px] text-[var(--fg)] cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={hidden}
                onChange={(e) => setHidden(e.target.checked)}
                className="w-4 h-4 accent-[var(--fg)] cursor-pointer"
              />
              <span>Hide project</span>
            </label>
          </div>
        </div>

        {/* Right Column: Project Metadata & Links */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Project Title *</label>
              <input name="title" defaultValue={project.title} required className={INPUT_CLASS} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Category *</label>
              <input name="category" defaultValue={project.category} required className={INPUT_CLASS} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                defaultValue={project.position || ""}
                placeholder="e.g. Full-Stack Developer, UI/UX Designer, QA"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className={LABEL_CLASS}>Summary *</label>
            <textarea
              name="subtitle"
              defaultValue={project.subtitle}
              required
              rows={4}
              className={`${INPUT_CLASS} resize-y`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Live Link</label>
              <input
                name="projectUrl"
                type="url"
                defaultValue={project.projectUrl || ""}
                placeholder="https://…"
                className={INPUT_CLASS}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>GitHub Link</label>
              <input
                name="githubUrl"
                type="url"
                defaultValue={project.githubUrl || ""}
                placeholder="https://github.com/…"
                className={INPUT_CLASS}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className={LABEL_CLASS}>Display Order</label>
              <input
                name="order"
                type="number"
                min={1}
                defaultValue={project.order ?? 1}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
        <button
          type="button"
          disabled={deleting || loading}
          onClick={handleDelete}
          className="px-4 py-2.5 rounded-full border border-red-500/50 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-[13px] inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
          <span>{project.id.startsWith("gh-") ? "Remove from portfolio" : "Delete project"}</span>
        </button>

        <div className="flex items-center gap-3">
          <Link
            href={backHref}
            className="px-5 py-2.5 rounded-full border border-[var(--border)] text-[13px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
          >
            Cancel
          </Link>
          <button
            disabled={loading || deleting}
            type="submit"
            className="px-6 py-2.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[13px] hover:opacity-85 transition-opacity inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            <span>{loading ? "Saving…" : "Save changes"}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
