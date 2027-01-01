import {
  Hero,
  About,
  Portfolio,
  Expertise,
  Affiliates,
  Certificates,
  StackSection,
  BlogSection,
  Contact,
} from "@/components";
import {
  fetchGitHubProjects,
  fetchGitHubExpertise,
  fetchGitHubAffiliates,
  fetchGitHubCertificates,
  fetchGitHubBlogPosts,
  fetchGitHubContributions,
} from "@/lib/github";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [projects, expertise, affiliates, certificates, posts, contributions] = await Promise.all([
    fetchGitHubProjects(),
    fetchGitHubExpertise(),
    fetchGitHubAffiliates(),
    fetchGitHubCertificates(),
    fetchGitHubBlogPosts(),
    fetchGitHubContributions(),
  ]);

  return (
    <>
      <Hero />
      <Portfolio projects={projects} />
      <About
        projectsCount={projects.length}
        contributionsCount={contributions.total}
        certificatesCount={certificates.length}
        affiliatesCount={affiliates.length}
      />
      <Expertise initialItems={expertise} />
      <Affiliates initialItems={affiliates} />
      <Certificates certificates={certificates} />
      <StackSection contributions={contributions} />
      <BlogSection posts={posts} />
      <Contact />
    </>
  );
}
