import { fetchGitHubAffiliates } from "@/lib/github";
import AffiliateList from "./AffiliateList";

export const dynamic = "force-dynamic";

export default async function AffiliatesAdminPage() {
  const items = await fetchGitHubAffiliates(undefined, true, false);

  return (
    <div className="flex flex-col gap-8 pb-20">
      <div className="pb-6 border-b border-[var(--border)]">
        <p className="text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] mb-2">
          04 · Affiliates
        </p>
        <h1 className="font-display text-[36px] sm:text-[44px] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
          Affiliates &amp; Positions
        </h1>
        <p className="text-[14px] text-[var(--muted)] leading-[1.7] max-w-2xl mt-2">
          Manage organizational roles, officer appointments, and institutional affiliations synced
          directly to{" "}
          <code className="font-mono text-[12px] text-[var(--fg)] bg-[var(--bg-elevated)] px-1.5 py-0.5 border border-[var(--border)]">
            affiliates/affiliates.json
          </code>{" "}
          on GitHub.
        </p>
      </div>

      <AffiliateList items={items} />
    </div>
  );
}
