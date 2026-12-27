"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { UploadButton } from "@/utils/uploadthing";
import { Loader2 } from "lucide-react";

const ClassicEditor = dynamic(() => import("@/components/admin/ClassicEditor"), { ssr: false });

const INPUT_CLASS =
  "w-full bg-[var(--bg)] border border-[var(--border)] px-3.5 py-2.5 text-[16px] sm:text-[13px] text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--fg)] transition-colors";
const LABEL_CLASS = "block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] font-medium mb-2";

export default function NewPostForm() {
  const router = useRouter();
  const [editorType] = useState<"html" | "json">("html");
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [published, setPublished] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/admin/blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          excerpt,
          content,
          coverImage,
          published,
          editorType,
        }),
      });

      if (response.ok) {
        router.push("/admin/blog");
        router.refresh();
      } else {
        const error = await response.json();
        alert("Error saving post: " + error.message);
      }
    } catch {
      alert("Something went wrong!");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 max-w-4xl">
      <div className="bg-[var(--bg-elevated)] p-6 md:p-8 border border-[var(--border)] flex flex-col gap-5">
        <div>
          <label className={LABEL_CLASS}>Article Title *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={INPUT_CLASS}
            placeholder="e.g. Building a Modern Portfolio with Next.js"
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>Summary / Excerpt *</label>
          <textarea
            required
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            className={`${INPUT_CLASS} h-24 resize-none`}
            placeholder="A brief overview of the article…"
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>Cover Image</label>
          {coverImage ? (
            <div className="relative w-full h-[220px] overflow-hidden border border-[var(--border)] bg-[var(--bg)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={coverImage} alt="Cover" className="object-cover w-full h-full" />
              <button
                type="button"
                onClick={() => setCoverImage(null)}
                className="absolute top-3 right-3 px-3.5 py-1.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[11px] hover:opacity-85 cursor-pointer"
              >
                Remove image
              </button>
            </div>
          ) : (
            <div className="p-6 border border-dashed border-[var(--border-strong)] bg-[var(--bg)] flex justify-center">
              <UploadButton
                endpoint="imageUploader"
                onClientUploadComplete={(res) => {
                  if (res && res.length > 0) {
                    setCoverImage(res[0].url);
                  }
                }}
                onUploadError={(error: Error) => {
                  alert(`Upload Error: ${error.message}`);
                }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="bg-[var(--bg-elevated)] p-6 md:p-8 border border-[var(--border)]">
        <label className={LABEL_CLASS}>Article Body</label>
        <div className="min-h-[400px] bg-white text-black border border-[var(--border)]">
          <ClassicEditor value={content} onChange={setContent} />
        </div>
      </div>

      <div className="bg-[var(--bg-elevated)] p-6 border border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
            className="w-4 h-4 accent-[var(--fg)] cursor-pointer"
          />
          <span className="text-[13px] text-[var(--fg)]">Publish immediately</span>
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="px-6 py-2.5 rounded-full bg-[var(--inverse-bg)] text-[var(--inverse-fg)] text-[13px] hover:opacity-85 transition-opacity inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          {isSubmitting && <Loader2 size={14} className="animate-spin" />}
          <span>{isSubmitting ? "Saving…" : "Publish article"}</span>
        </button>
      </div>
    </form>
  );
}
