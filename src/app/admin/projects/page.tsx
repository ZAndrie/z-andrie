import { fetchGitHubProjects } from "@/lib/github";
import { requireAdminPage } from "@/lib/adminAuth";
import ProjectList from "./ProjectList";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  await requireAdminPage();
  const projects = await fetchGitHubProjects(undefined, true, true);

  return (
    <div className="flex flex-col gap-8 pb-20">
      <div className="pb-6 border-b border-[var(--border)]">
        <p className="text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] mb-2">
          02 · Projects
        </p>
        <h1 className="font-display text-[36px] sm:text-[44px] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
          Projects
        </h1>
        <p className="text-[14px] text-[var(--muted)] leading-[1.7] max-w-2xl mt-2">
          Manage your featured work and showcase entries. Use Hide or Show to control which projects
          appear on your public portfolio.
        </p>
      </div>

      <ProjectList projects={projects} />
    </div>
  );
}
