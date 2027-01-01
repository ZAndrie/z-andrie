import { Portfolio } from "@/components";
import { fetchGitHubProjects } from "@/lib/github";

export const dynamic = "force-dynamic";

export default async function WorksPage() {
  const projects = await fetchGitHubProjects();

  return (
    <div className="pt-16">
      <Portfolio projects={projects} showAllByDefault />
    </div>
  );
}
