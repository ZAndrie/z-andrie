import {
  Hero,
  About,
  Portfolio,
  Expertise,
  Certificates,
  BlogSection,
  Contact,
} from "@/components";
import {
  fetchGitHubProjects,
  fetchGitHubExpertise,
  fetchGitHubCertificates,
  fetchGitHubBlogPosts,
} from "@/lib/github";

export const revalidate = 0;

export default async function Home() {
  const [projects, expertise, certificates, posts] = await Promise.all([
    fetchGitHubProjects(),
    fetchGitHubExpertise(),
    fetchGitHubCertificates(),
    fetchGitHubBlogPosts(),
  ]);

  return (
    <>
      <Hero />
      <About />
      <Portfolio projects={projects} />
      <Expertise initialItems={expertise} />
      <Certificates certificates={certificates} />
      <BlogSection posts={posts} />
      <Contact />
    </>
  );
}
