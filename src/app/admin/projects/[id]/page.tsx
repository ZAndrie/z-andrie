import { fetchGitHubProjects } from "@/lib/github";
import { requireAdminPage } from "@/lib/adminAuth";
import EditProjectForm from "./EditProjectForm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buildProjectListQuery, parseProjectListParams } from "../projectListQuery";

export const dynamic = "force-dynamic";

export default async function EditProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage();
  const [resolvedParams, resolvedSearchParams, projects] = await Promise.all([
    params,
    searchParams,
    fetchGitHubProjects(undefined, true, true),
  ]);
  const project = projects.find((p) => p.id === resolvedParams.id);

  if (!project) {
    notFound();
  }

  const returnQuery = buildProjectListQuery(parseProjectListParams(resolvedSearchParams));
  const backHref = `/admin/projects${returnQuery}`;

  return (
    <div className="flex flex-col gap-8 pb-20">
      <div className="pb-6 border-b border-[var(--border)]">
        <Link
          href={backHref}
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

      <EditProjectForm project={project} backHref={backHref} />
    </div>
  );
}
