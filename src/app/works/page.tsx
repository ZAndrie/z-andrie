import { Portfolio } from "@/components";
import { fetchGitHubProjects } from "@/lib/github";

export const revalidate = 120;

export default async function WorksPage() {
  const projects = await fetchGitHubProjects();

  return (
    <div className="pt-16">
      <Portfolio projects={projects} showAllByDefault />
    </div>
  );
}
