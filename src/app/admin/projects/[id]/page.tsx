import { fetchGitHubProjects } from "@/lib/github";
import { requireAdminPage } from "@/lib/adminAuth";
import EditProjectForm from "./EditProjectForm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const resolvedParams = await params;
  const projects = await fetchGitHubProjects(undefined, true, true);
  const project = projects.find((p) => p.id === resolvedParams.id);

  if (!project) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-8 pb-20">
      <div className="pb-6 border-b border-[var(--border)]">
        <Link
          href="/admin/projects"
          className="inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors mb-4"
        >
          <ArrowLeft size={14} />
          <span>Back to projects</span>
        </Link>
        <h1 className="font-display text-[36px] sm:text-[42px] leading-[1.05] tracking-[-0.025em] text-[var(--fg)]">
          Edit Project
        </h1>
        <p className="text-[14px] text-[var(--muted)] mt-1.5">
          Updating showcase record for <strong className="text-[var(--fg)]">{project.title}</strong>.
        </p>
      </div>

      <EditProjectForm project={project} />
    </div>
  );
}
