import { fetchGitHubAffiliates } from "@/lib/github";
import { requireAdminPage } from "@/lib/adminAuth";
import AffiliateList from "./AffiliateList";

export const dynamic = "force-dynamic";

export default async function AffiliatesAdminPage() {
  await requireAdminPage();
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
          Manage your organizational roles, positions, and affiliations displayed on your portfolio
          and resume.
        </p>
      </div>

      <AffiliateList items={items} />
    </div>
  );
}
