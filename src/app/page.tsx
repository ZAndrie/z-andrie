import {
  Hero,
  About,
  Portfolio,
  Expertise,
  Affiliates,
  Certificates,
  BlogSection,
  Contact,
} from "@/components";
import {
  fetchGitHubProjects,
  fetchGitHubExpertise,
  fetchGitHubAffiliates,
  fetchGitHubCertificates,
  fetchGitHubBlogPosts,
} from "@/lib/github";

export const revalidate = 120;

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
      <Hero />
      <About />
      <Portfolio projects={projects} />
      <Expertise initialItems={expertise} />
      <Affiliates initialItems={affiliates} />
      <Certificates certificates={certificates} />
      <BlogSection posts={posts} />
      <Contact />
    </>
  );
}
