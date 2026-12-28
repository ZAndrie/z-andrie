import {
  Hero,
  About,
  Portfolio,
  Expertise,
  Affiliates,
  Certificates,
  BlogSection,
  Process,
  Contact,
} from "@/components";
import {
  fetchGitHubProjects,
  fetchGitHubExpertise,
  fetchGitHubAffiliates,
  fetchGitHubCertificates,
  fetchGitHubBlogPosts,
} from "@/lib/github";

export const revalidate = 0;

export default async function Home() {
  const [projects, expertise, affiliates, certificates, posts] = await Promise.all([
    fetchGitHubProjects(),
    fetchGitHubExpertise(),
    fetchGitHubAffiliates(),
    fetchGitHubCertificates(),
    fetchGitHubBlogPosts(),
  ]);

  return (
    <>
      <Hero
        projectCount={projects.length}
        certificateCount={certificates.length}
        affiliateCount={affiliates.length}
      />
      <About
        certificateCount={certificates.length}
        projectCount={projects.length}
      />
      <Portfolio projects={projects} />
      <Expertise initialItems={expertise} />
      <Affiliates initialItems={affiliates} />
      <Certificates certificates={certificates} />
      <BlogSection posts={posts} />
      <Process />
      <Contact />
    </>
  );
}
