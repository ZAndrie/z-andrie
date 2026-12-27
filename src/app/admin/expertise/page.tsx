import { fetchGitHubExpertise } from "@/lib/github";
import ExpertiseList from "./ExpertiseList";

export const dynamic = "force-dynamic";

export default async function ExpertiseAdminPage() {
  const items = await fetchGitHubExpertise(undefined, true);

  return (
    <div className="flex flex-col gap-8 pb-20">
      <div className="pb-6 border-b border-[var(--border)]">
        <p className="text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] mb-2">
          03 · Expertise
        </p>
        <h1 className="font-display text-[36px] sm:text-[44px] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
          Expertise &amp; Trajectory
        </h1>
        <p className="text-[14px] text-[var(--muted)] leading-[1.7] max-w-2xl mt-2">
          Skills, education milestones, and work experience synced directly to{" "}
          <code className="font-mono text-[12px] text-[var(--fg)] bg-[var(--bg-elevated)] px-1.5 py-0.5 border border-[var(--border)]">
            expertise/expertise.json
          </code>{" "}
          on GitHub.
        </p>
      </div>

      <ExpertiseList items={items} />
    </div>
  );
}
