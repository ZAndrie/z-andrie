import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/adminAuth";
import NewPostForm from "./NewPostForm";

export const dynamic = "force-dynamic";

export default async function NewPostPage() {
  await requireAdminPage();
  return (
    <div className="flex flex-col gap-8 pb-20">
      <div className="pb-6 border-b border-[var(--border)]">
        <Link
          href="/admin/blog"
          className="inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors mb-4"
        >
          <ArrowLeft size={14} />
          <span>Back to devlogs</span>
        </Link>
        <h1 className="font-display text-[36px] sm:text-[42px] leading-[1.05] tracking-[-0.025em] text-[var(--fg)]">
          New Article
        </h1>
        <p className="text-[14px] text-[var(--muted)] mt-1.5 max-w-xl">
          Write a new article, project note, or update for your portfolio.
        </p>
      </div>

      <NewPostForm />
    </div>
  );
}
