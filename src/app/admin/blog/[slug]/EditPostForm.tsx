"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { UploadButton } from "@/utils/uploadthing";
import { Loader2, UploadCloud, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import type { GitHubBlogPost } from "@/lib/github";
import { useAdminToast } from "@/components/admin/AdminToast";

const ClassicEditor = dynamic(() => import("@/components/admin/ClassicEditor"), { ssr: false });

const INPUT_CLASS =
  "w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--border-strong)] px-3.5 py-2.5 text-[16px] sm:text-[13px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] focus:ring-2 focus:ring-[var(--fg)]/10 transition-all";
const LABEL_CLASS =
  "block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] font-medium mb-2";

export default function EditPostForm({ post }: { post: GitHubBlogPost }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [title, setTitle] = useState(post.title);
  const [category, setCategory] = useState(post.category || "Web Development");
  const [excerpt, setExcerpt] = useState(post.excerpt || "");
  const [content, setContent] = useState(post.rawContent || post.content || "");
  const [coverImageUrl, setCoverImageUrl] = useState(post.coverImage || "");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [published, setPublished] = useState(Boolean(post.published));
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setCoverFile(selected);
    setCoverPreview(URL.createObjectURL(selected));
    setCoverImageUrl("");
    setFeedback(null);
  };

  const handleClearCover = () => {
    setCoverFile(null);
    setCoverPreview(null);
    setCoverImageUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    try {
      let coverFileBase64: string | undefined;
      let coverFileName: string | undefined;

      if (coverFile) {
        coverFileBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = String(reader.result || "");
            resolve(result.includes(",") ? result.split(",")[1] : result);
          };
          reader.onerror = reject;
          reader.readAsDataURL(coverFile);
        });
        coverFileName = coverFile.name;
      }

      const res = await fetch("/api/admin/blog", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalSlug: post.slug,
          filePath: post.filePath,
          date: post.createdAt,
          title,
          category,
          excerpt,
          content,
          coverImage: coverImageUrl || "",
          coverFileName,
          coverFileBase64,
          published,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (typeof data.coverImage === "string") {
          setCoverImageUrl(data.coverImage);
        }
        setCoverFile(null);
        setCoverPreview(null);
        setFeedback({ type: "success", text: "Article changes saved." });
        toast.success("Article saved", `Changes to "${title}" have been saved.`);
        router.refresh();
      } else {
        const errorText = data.message || "Could not update article.";
        setFeedback({ type: "error", text: errorText });
        toast.error("Save failed", errorText);
      }
    } catch {
      const errorText = "Network error while saving article.";
      setFeedback({ type: "error", text: errorText });
      toast.error("Save failed", errorText);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Permanently delete "${title}"? This removes the file from your repository.`)) {
      return;
    }
    setIsDeleting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/blog", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: post.slug,
          filePath: post.filePath,
        }),
      });

      if (res.ok) {
        toast.success("Article deleted", `Deleted "${title}".`);
        router.push("/admin/blog");
        router.refresh();
      } else {
        const err = await res.json().catch(() => ({}));
        const errorText = err.message || "Could not delete article.";
        setFeedback({ type: "error", text: errorText });
        toast.error("Delete failed", errorText);
      }
    } catch {
      const errorText = "Network error while deleting article.";
      setFeedback({ type: "error", text: errorText });
      toast.error("Delete failed", errorText);
    } finally {
      setIsDeleting(false);
    }
  };

  const activePreview = coverPreview || coverImageUrl || null;

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6 w-full mx-auto">
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-[13px] flex items-center gap-2 ${
            feedback.type === "error"
              ? "border-red-500/60 bg-[var(--surface)] text-red-600 dark:text-red-400"
              : "border-[var(--fg)] bg-[var(--surface)] text-[var(--fg)]"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={15} className="shrink-0" />
          ) : (
            <AlertCircle size={15} className="shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="rounded-2xl bg-[var(--surface)] p-6 md:p-8 border border-[var(--border)] shadow-[var(--card-shadow)] flex flex-col gap-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-2">
            <label className={LABEL_CLASS}>Article Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Category</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label className={LABEL_CLASS}>Summary / Excerpt *</label>
          <textarea
            required
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            rows={4}
            className={`${INPUT_CLASS} min-h-[104px] max-h-[260px] resize-y overflow-y-auto`}
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>Cover Image</label>
          {activePreview ? (
            <div className="relative w-full h-[240px] rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={activePreview} alt="Cover preview" className="object-cover w-full h-full" />
              <button
                type="button"
                onClick={handleClearCover}
                className="absolute top-3 right-3 px-3.5 py-1.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[11px] hover:opacity-85 cursor-pointer"
              >
                Change / remove image
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="p-5 rounded-xl border border-dashed border-[var(--border-strong)] hover:border-[var(--fg)] bg-[var(--bg)] flex flex-col items-center justify-center text-center cursor-pointer transition-colors">
                  <UploadCloud size={20} strokeWidth={1.5} className="text-[var(--muted)] mb-1.5" />
                  <span className="text-[13px] text-[var(--fg)]">Upload replacement cover</span>
                  <span className="text-[11px] text-[var(--muted)] mt-0.5">
                    PNG, JPG, WEBP · Saved directly to GitHub
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/jpg,image/gif"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                <div className="p-5 rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] flex flex-col items-center justify-center gap-1.5">
                  <UploadButton
                    endpoint="imageUploader"
                    onClientUploadComplete={(res) => {
                      if (res && res.length > 0) {
                        const uploadedUrl =
                          (res[0] as { ufsUrl?: string; url?: string }).ufsUrl || res[0].url;
                        if (uploadedUrl) {
                          setCoverFile(null);
                          setCoverPreview(null);
                          setCoverImageUrl(uploadedUrl);
                        }
                      }
                    }}
                    onUploadError={(error: Error) => {
                      const errorText = `Upload error: ${error.message}`;
                      setFeedback({ type: "error", text: errorText });
                      toast.error("Cover upload failed", error.message);
                    }}
                  />
                  <span className="text-[11px] text-[var(--muted)]">Or upload via UploadThing</span>
                </div>
              </div>

              <input
                type="url"
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                placeholder="Or paste a direct image URL (https://…)"
                className={INPUT_CLASS}
              />
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-[var(--surface)] p-6 md:p-8 border border-[var(--border)] shadow-[var(--card-shadow)]">
        <label className={LABEL_CLASS}>Article Body</label>
        <div className="rounded-xl bg-white text-black border border-[var(--border)] overflow-hidden">
          <ClassicEditor value={content} onChange={setContent} />
        </div>
      </div>

      <div className="rounded-2xl bg-[var(--surface)] p-6 border border-[var(--border)] shadow-[var(--card-shadow)] flex flex-wrap items-center justify-between gap-4">
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
            className="w-4 h-4 accent-[var(--fg)] cursor-pointer"
          />
          <span className="text-[13px] text-[var(--fg)]">Published on public portfolio</span>
        </label>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isDeleting || isSaving}
            onClick={handleDelete}
            className="px-4 py-2.5 rounded-full border border-red-500/50 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-[13px] inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            <span>{isDeleting ? "Deleting…" : "Delete"}</span>
          </button>

          <Link
            href="/admin/blog"
            className="px-4 py-2.5 rounded-full border border-[var(--border)] text-[13px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={isSaving || isDeleting}
            className="px-6 py-2.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[13px] hover:opacity-85 transition-opacity inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {isSaving && <Loader2 size={14} className="animate-spin" />}
            <span>{isSaving ? "Saving…" : "Save changes"}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
