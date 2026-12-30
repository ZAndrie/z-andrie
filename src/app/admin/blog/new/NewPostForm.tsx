"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { UploadButton } from "@/utils/uploadthing";
import { Loader2, UploadCloud, AlertCircle } from "lucide-react";
import { useAdminToast } from "@/components/admin/AdminToast";

const ClassicEditor = dynamic(() => import("@/components/admin/ClassicEditor"), { ssr: false });

const INPUT_CLASS =
  "w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--border-strong)] px-3.5 py-2.5 text-[16px] sm:text-[13px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] focus:ring-2 focus:ring-[var(--fg)]/10 transition-all";
const LABEL_CLASS =
  "block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] font-medium mb-2";

export default function NewPostForm() {
  const router = useRouter();
  const toast = useAdminToast();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Web Development");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [published, setPublished] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setCoverFile(selected);
    setCoverPreview(URL.createObjectURL(selected));
    setCoverImageUrl("");
    setErrorMsg(null);
  };

  const handleClearCover = () => {
    setCoverFile(null);
    setCoverPreview(null);
    setCoverImageUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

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

      const response = await fetch("/api/admin/blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          excerpt,
          content,
          coverImage: coverImageUrl || null,
          coverFileName,
          coverFileBase64,
          published,
        }),
      });

      if (response.ok) {
        toast.success(
          published ? "Article published" : "Draft saved",
          `"${title}" has been saved.`
        );
        router.push("/admin/blog");
        router.refresh();
      } else {
        const error = await response.json().catch(() => ({}));
        const errorText = error.message || "Could not save article.";
        setErrorMsg(errorText);
        toast.error("Save failed", errorText);
      }
    } catch {
      const errorText = "Network error while publishing article.";
      setErrorMsg(errorText);
      toast.error("Save failed", errorText);
    } finally {
      setIsSubmitting(false);
    }
  };

  const activePreview = coverPreview || coverImageUrl || null;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 max-w-4xl">
      {errorMsg && (
        <div className="p-3.5 rounded-xl border border-red-500/60 bg-[var(--surface)] text-red-600 dark:text-red-400 text-[13px] flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0" />
          <span>{errorMsg}</span>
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
              placeholder="e.g. Allocat: Giving Everyday Money a Clear Place"
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Category</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={INPUT_CLASS}
              placeholder="e.g. Case Study"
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
            placeholder="A concise overview displayed on the portfolio and archive…"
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
                Remove image
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="p-5 rounded-xl border border-dashed border-[var(--border-strong)] hover:border-[var(--fg)] bg-[var(--bg)] flex flex-col items-center justify-center text-center cursor-pointer transition-colors">
                  <UploadCloud size={20} strokeWidth={1.5} className="text-[var(--muted)] mb-1.5" />
                  <span className="text-[13px] text-[var(--fg)]">Upload cover image</span>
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
                      setErrorMsg(`Upload error: ${error.message}`);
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
          <span className="text-[13px] text-[var(--fg)]">
            Publish immediately (uncheck to save as draft)
          </span>
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="px-6 py-2.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[13px] hover:opacity-85 transition-opacity inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          {isSubmitting && <Loader2 size={14} className="animate-spin" />}
          <span>{isSubmitting ? "Saving…" : published ? "Publish article" : "Save draft"}</span>
        </button>
      </div>
    </form>
  );
}
