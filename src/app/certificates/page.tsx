import { Certificates } from "@/components";
import { fetchGitHubCertificates } from "@/lib/github";

export const revalidate = 120;

export default async function CertificatesPage() {
  const certificates = await fetchGitHubCertificates();

  return (
    <>
      <Certificates certificates={certificates} showAllByDefault />
    </>
  );
}
