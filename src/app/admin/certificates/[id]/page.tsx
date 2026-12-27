import { fetchGitHubCertificates } from "@/lib/github";
import { requireAdminPage } from "@/lib/adminAuth";
import EditCertificateForm from "./EditCertificateForm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function EditCertificatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const resolvedParams = await params;
  const certificates = await fetchGitHubCertificates(undefined, true);
  const certificate = certificates.find((c) => c.id === resolvedParams.id);

  if (!certificate) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-8 pb-20">
      <div className="pb-6 border-b border-[var(--border)]">
        <Link
          href="/admin/certificates"
          className="inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors mb-4"
        >
          <ArrowLeft size={14} />
          <span>Back to credentials</span>
        </Link>
        <h1 className="font-display text-[36px] sm:text-[42px] leading-[1.05] tracking-[-0.025em] text-[var(--fg)]">
          Edit Credential
        </h1>
        <p className="text-[14px] text-[var(--muted)] mt-1.5">
          Updating record for <strong className="text-[var(--fg)]">{certificate.title}</strong>.
        </p>
      </div>

      <EditCertificateForm certificate={certificate} />
    </div>
  );
}
