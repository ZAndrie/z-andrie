import { fetchGitHubCertificates } from "@/lib/github";
import CertificateList from "./CertificateList";

export const dynamic = "force-dynamic";

export default async function CertificatesAdminPage() {
  const certificates = await fetchGitHubCertificates(undefined, true);

  return (
    <div className="flex flex-col gap-8 pb-20">
      <div className="pb-6 border-b border-[var(--border)]">
        <p className="text-[12px] uppercase tracking-[0.14em] text-[var(--muted)] mb-2">
          05 · Credentials
        </p>
        <h1 className="font-display text-[36px] sm:text-[44px] leading-[1.04] tracking-[-0.025em] text-[var(--fg)]">
          Credentials &amp; Certificates
        </h1>
        <p className="text-[14px] text-[var(--muted)] leading-[1.7] max-w-2xl mt-2">
          Academic honors, diplomas, and technical certifications synced directly to{" "}
          <code className="font-mono text-[12px] text-[var(--fg)] bg-[var(--bg-elevated)] px-1.5 py-0.5 border border-[var(--border)]">
            certificates/certificates.json
          </code>{" "}
          on GitHub.
        </p>
      </div>

      <CertificateList certificates={certificates} />
    </div>
  );
}
