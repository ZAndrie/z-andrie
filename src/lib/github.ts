import { certificatesData } from "@/data/certificates";
import { sanitizeBlogHtml } from "@/lib/sanitize";
import fs from "fs";
import path from "path";

function getLocalHiddenProjectIds(): Set<string> {
  try {
    const filePath = path.join(process.cwd(), "src", "data", "project-settings.json");
    if (fs.existsSync(filePath)) {
      const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      return new Set(data.hiddenProjectIds || []);
    }
  } catch {
    // fallback
  }
  return new Set();
}

export interface GitHubProject {
  id: string;
  title: string;
  category: string;
  subtitle: string;
  imageUrl: string;
  projectUrl?: string;
  githubUrl: string;
  stars: number;
  language?: string;
  topics?: string[];
  createdAt: string;
  updatedAt: string;
  order: number;
  hidden?: boolean;
}

export interface GitHubCertificate {
  id: string;
  title: string;
  issuer: string;
  date: string;
  imageUrl: string;
  repoUrl?: string;
  order?: number;
}

export interface GitHubBlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage?: string | null;
  published: boolean;
  createdAt: string;
  githubUrl?: string;
  editorType?: string;
}

export interface GitHubExpertiseItem {
  id: string;
  category: "skills" | "education" | "experience";
  title: string;
  subtitle?: string;
  year: string;
  percentage: string;
  order?: number;
  discipline?: string;
  desc?: string;
  tags?: string[];
  bullets?: string[];
  institution?: string;
  roleType?: string;
  spotlightWord?: string;
}

export interface GitHubAffiliateItem {
  id: string;
  organization: string;
  position: string;
  period: string;
  location?: string;
  description?: string;
  url?: string;
  status?: string;
  order?: number;
}

interface RawGitHubRepo {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  html_url: string;
  description: string | null;
  fork: boolean;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  homepage: string | null;
  size: number;
  stargazers_count: number;
  watchers_count: number;
  language: string | null;
  topics?: string[];
  default_branch: string;
}

interface GitHubContentItem {
  name: string;
  path: string;
  sha: string;
  size: number;
  url: string;
  html_url: string;
  git_url: string;
  download_url: string | null;
  type: "file" | "dir";
}

// Beautify names into human readable titles
function formatTitle(name: string): string {
  return name
    .replace(/\.[^/.]+$/, "") // remove extension
    .replace(/[-_]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim();
}

// Format category for filtering
function determineCategory(language: string | null, topics?: string[]): string {
  if (topics && topics.length > 0) {
    const topTopic = topics[0].toLowerCase();
    if (["fullstack", "frontend", "backend", "web", "ai", "machine-learning", "mobile"].includes(topTopic)) {
      return topTopic.toUpperCase();
    }
  }

  if (!language) return "Web Development";
  const lang = language.toLowerCase();

  if (lang === "blade" || lang === "php") return "PHP / Blade";
  if (lang === "typescript") return "TypeScript";
  if (lang === "javascript") return "JavaScript";
  if (lang === "python") return "Python / AI";
  if (lang === "html" || lang === "css") return "Frontend";
  if (lang === "c++" || lang === "c" || lang === "c#") return "Software Dev";

  return language;
}

// Basic markdown to HTML parser for GitHub .md files
function simpleMarkdownToHtml(markdown: string): string {
  let html = markdown
    // Remove YAML frontmatter if present
    .replace(/^---[\s\S]*?---/, "")
    // Headers
    .replace(/^### (.*$)/gim, "<h3>$1</h3>")
    .replace(/^## (.*$)/gim, "<h2>$1</h2>")
    .replace(/^# (.*$)/gim, "<h1>$1</h1>")
    // Blockquotes
    .replace(/^\> (.*$)/gim, "<blockquote>$1</blockquote>")
    // Bold / Italic
    .replace(/\*\*(.*)\*\*/gim, "<strong>$1</strong>")
    .replace(/\*(.*)\*/gim, "<em>$1</em>")
    // Images
    .replace(/!\[(.*?)\]\((.*?)\)/gim, '<img alt="$1" src="$2" class="my-6 rounded-lg shadow" />')
    // Links
    .replace(/\[(.*?)\]\((.*?)\)/gim, '<a href="$2" target="_blank" rel="noreferrer" class="text-[var(--color-primary)] underline">$1</a>')
    // Unordered lists
    .replace(/^\- (.*$)/gim, "<li>$1</li>")
    .replace(/^\* (.*$)/gim, "<li>$1</li>")
    // Paragraphs
    .split("\n\n")
    .map((paragraph) => {
      const trimmed = paragraph.trim();
      if (!trimmed) return "";
      if (
        trimmed.startsWith("<h") ||
        trimmed.startsWith("<blockquote") ||
        trimmed.startsWith("<li") ||
        trimmed.startsWith("<img")
      ) {
        return trimmed;
      }
      return `<p class="mb-6 leading-relaxed">${trimmed.replace(/\n/g, "<br />")}</p>`;
    })
    .join("\n");

  return sanitizeBlogHtml(html);
}

function getHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "ZAndrie-Portfolio",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

export function getContentRepoName(): string {
  return process.env.GITHUB_CONTENT_REPO || "portfolio-contents";
}

// ==========================================
export async function fetchGitHubProjects(
  customUsername?: string,
  bypassCache: boolean = false,
  includeHidden: boolean = false
): Promise<GitHubProject[]> {
  const username = customUsername || process.env.GITHUB_USERNAME || "ZAndrie";
  const cacheOption = bypassCache ? { cache: "no-store" as const } : { next: { revalidate: 60 } };

  try {
    // 1. Fetch custom projects / repository overrides from portfolio-contents repository
    let customProjects: any[] = [];
    try {
      const rawRes = await fetch(
        `https://raw.githubusercontent.com/${username}/portfolio-contents/main/projects/projects.json`,
        cacheOption
      );
      if (rawRes.ok) {
        const data = await rawRes.json();
        if (Array.isArray(data) && data.length > 0) {
          customProjects = data;
        }
      }
    } catch {
      // continue to GitHub API check
    }
    try {
      const contentRepo = getContentRepoName();
      const repoCandidates = Array.from(new Set([contentRepo, "portfolio-contents"]));
      for (const cRepo of repoCandidates) {
        for (const jPath of ["projects/projects.json", "projects.json"]) {
          try {
            const res = await fetch(
              `https://api.github.com/repos/${username}/${cRepo}/contents/${jPath}`,
              { headers: getHeaders(), ...cacheOption }
            );
            if (res.ok) {
              const data = await res.json();
              if (data.download_url) {
                const fileRes = await fetch(data.download_url, { ...cacheOption });
                if (fileRes.ok) {
                  const parsed = await fileRes.json();
                  if (Array.isArray(parsed)) {
                    customProjects = parsed;
                    break;
                  }
                }
              }
            }
          } catch {
            // continue checking
          }
        }
        if (customProjects.length > 0) break;
      }
    } catch (e) {
      console.warn("Could not fetch projects.json from content repo:", e);
    }

    // 2. Fetch live public repositories from GitHub
    const response = await fetch(
      `https://api.github.com/users/${username}/repos?sort=pushed&per_page=100`,
      {
        headers: getHeaders(),
        ...cacheOption,
      }
    );

    let projectRepos: RawGitHubRepo[] = [];
    if (response.ok) {
      const repos: RawGitHubRepo[] = await response.json();
      if (Array.isArray(repos)) {
        const contentRepo = getContentRepoName().toLowerCase();
        const excludedRepos = [
          contentRepo,
          "portfolio-contents",
          "portfolio-content",
          "portfolio-data",
          "portfolio-assets",
          "certificates-repository",
          "certificates",
          "my-certificates",
          "blogs-repository",
          "blog-repository",
          "blogs",
          "blog",
          "articles",
          "posts",
          "expertise-repository",
          "expertise",
          "z-andrie",
          "portfolio",
        ];

        projectRepos = repos.filter((repo) => {
          const repoNameLower = repo.name.toLowerCase();
          if (excludedRepos.includes(repoNameLower)) {
            return false;
          }
          if (repo.name.toLowerCase() === username.toLowerCase() && repo.size < 50 && !repo.description) {
            return false;
          }
          return !repo.private && !repo.fork;
        });
      }
    }

    const localHiddenIds = getLocalHiddenProjectIds();

    const projectPromises = projectRepos.map(async (repo, index) => {
      const defaultTitle = formatTitle(repo.name);
      const defaultCategory = determineCategory(repo.language, repo.topics);
      const defaultSubtitle =
        repo.description ||
        (repo.language
          ? `${repo.language} project featuring interactive design and robust system architecture.`
          : `Project repository developed by ${username}.`);

      let imageUrl = `https://opengraph.githubassets.com/1/${username}/${repo.name}`;

      // Check if the repository contains an uploaded preview image
      try {
        const contentsRes = await fetch(
          `https://api.github.com/repos/${username}/${repo.name}/contents`,
          {
            headers: getHeaders(),
            ...cacheOption,
          }
        );

        if (contentsRes.ok) {
          const files: GitHubContentItem[] = await contentsRes.json();
          if (Array.isArray(files)) {
            const imageFiles = files.filter((f) =>
              /\.(png|jpg|jpeg|webp|gif|svg)$/i.test(f.name)
            );

            if (imageFiles.length > 0) {
              const explicitCover = imageFiles.find((f) =>
                /image|cover|preview|screenshot|banner|thumb|showcase/i.test(f.name)
              );
              const repoMatch = imageFiles.find((f) =>
                f.name.toLowerCase().includes(repo.name.toLowerCase().replace(/[-_]/g, ""))
              );
              const generalImage = imageFiles.find((f) =>
                !/training|history|loss|epoch|metric|confusion|roc|curve/i.test(f.name)
              );

              const preferred = explicitCover || repoMatch || generalImage;
              if (preferred) {
                imageUrl =
                  preferred.download_url ||
                  `https://raw.githubusercontent.com/${username}/${repo.name}/${repo.default_branch || "main"}/${preferred.path}`;
              }
            }
          }
        }
      } catch {
        // Fallback to default openGraphUrl
      }

      // Check if this GitHub repo has custom overrides in projects.json
      const override = customProjects.find(
        (cp: any) =>
          cp.id === `gh-${repo.id}` ||
          (cp.githubUrl && cp.githubUrl.toLowerCase() === repo.html_url.toLowerCase())
      );

      const isHidden =
        Boolean(override?.hidden) ||
        localHiddenIds.has(`gh-${repo.id}`) ||
        localHiddenIds.has(repo.name) ||
        localHiddenIds.has(String(repo.id));

      return {
        id: `gh-${repo.id}`,
        title: override?.title || defaultTitle,
        category: override?.category || defaultCategory,
        subtitle: override?.subtitle || defaultSubtitle,
        imageUrl: override?.imageUrl || imageUrl,
        projectUrl: override?.projectUrl !== undefined && override?.projectUrl !== "" ? override.projectUrl : (repo.homepage || repo.html_url),
        githubUrl: override?.githubUrl || repo.html_url,
        stars: repo.stargazers_count || 0,
        language: repo.language || undefined,
        topics: repo.topics || [],
        createdAt: repo.created_at,
        updatedAt: override?.updatedAt || repo.pushed_at || repo.updated_at,
        order: override?.order !== undefined ? override.order : index + 1,
        hidden: isHidden,
      };
    });

    const resolvedRepoProjects = await Promise.all(projectPromises);

    // 3. Standalone added projects (created via admin panel not mapped to a raw repo)
    const standaloneProjects: GitHubProject[] = customProjects
      .filter((cp: any) => !projectRepos.some((repo) => cp.id === `gh-${repo.id}` || (cp.githubUrl && cp.githubUrl.toLowerCase() === repo.html_url.toLowerCase())))
      .map((cp: any, idx: number) => ({
        id: cp.id || `proj-${Date.now()}-${idx}`,
        title: cp.title || "Custom Project",
        category: cp.category || "Web Development",
        subtitle: cp.subtitle || "",
        imageUrl: cp.imageUrl || "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&q=80&w=1200",
        projectUrl: cp.projectUrl || "",
        githubUrl: cp.githubUrl || "",
        stars: cp.stars || 0,
        language: cp.language || undefined,
        topics: cp.topics || [],
        createdAt: cp.createdAt || new Date().toISOString(),
        updatedAt: cp.updatedAt || new Date().toISOString(),
        order: cp.order !== undefined ? cp.order : (resolvedRepoProjects.length + idx + 1),
        hidden: Boolean(cp.hidden) || localHiddenIds.has(cp.id),
      }));

    // Combine standalone projects from portfolio-contents/projects/projects.json and live GitHub repos
    const allProjects = [...resolvedRepoProjects, ...standaloneProjects];
    allProjects.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

    if (!includeHidden) {
      return allProjects.filter((p) => !p.hidden);
    }

    return allProjects;
  } catch (error) {
    console.error("Failed to fetch GitHub projects:", error);
    return getFallbackProjects();
  }
}

// ==========================================
// 2. CERTIFICATES (From GitHub Repository)
// ==========================================
export async function fetchGitHubCertificates(customUsername?: string, bypassCache: boolean = false): Promise<GitHubCertificate[]> {
  const username = customUsername || process.env.GITHUB_USERNAME || "ZAndrie";
  const contentRepo = getContentRepoName();
  const repoCandidates = Array.from(new Set([contentRepo, "portfolio-contents"]));
  const cacheOption = bypassCache ? { cache: "no-store" as const } : { next: { revalidate: 60 } };

  // Fast direct raw fetch without GitHub API rate limits
  try {
    const rawRes = await fetch(
      `https://raw.githubusercontent.com/${username}/portfolio-contents/main/certificates/certificates.json`,
      cacheOption
    );
    if (rawRes.ok) {
      const data = await rawRes.json();
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch {
    // continue
  }

  for (const repoName of repoCandidates) {
    try {
      // 1. First check if certificates/ subfolder exists (in unified repo)
      try {
        const subfolderRes = await fetch(
          `https://api.github.com/repos/${username}/${repoName}/contents/certificates`,
          { headers: getHeaders(), ...cacheOption }
        );
        if (subfolderRes.ok) {
          const subContents: GitHubContentItem[] = await subfolderRes.json();
          if (Array.isArray(subContents)) {
            const jsonFile = subContents.find((c) => c.name.toLowerCase() === "certificates.json" || c.name.toLowerCase() === "data.json");
            if (jsonFile && jsonFile.download_url) {
              const jsonRes = await fetch(jsonFile.download_url, { ...cacheOption });
              if (jsonRes.ok) {
                const data = await jsonRes.json();
                if (Array.isArray(data) && data.length > 0) return data;
              }
            }

            const imageFiles = subContents.filter((c) => /\.(png|jpg|jpeg|webp|pdf|svg)$/i.test(c.name));
            if (imageFiles.length > 0) {
              return imageFiles.map((file, index) => ({
                id: `cert-${file.sha}`,
                title: formatTitle(file.name),
                issuer: "Verified Credential",
                date: "GitHub Verified",
                imageUrl: file.download_url || `https://raw.githubusercontent.com/${username}/${repoName}/main/${file.path}`,
                repoUrl: file.html_url,
                order: index + 1,
              }));
            }
          }
        }
      } catch {
        // subfolder didn't exist, proceed to root check
      }

      // 2. Check repository root
      const response = await fetch(
        `https://api.github.com/repos/${username}/${repoName}/contents`,
        {
          headers: getHeaders(),
          ...cacheOption,
        }
      );

      if (response.ok) {
        const contents: GitHubContentItem[] = await response.json();
        if (Array.isArray(contents)) {
          // Check for certificates.json or data.json
          const jsonFile = contents.find((c) => c.name.toLowerCase() === "certificates.json" || c.name.toLowerCase() === "data.json");
          if (jsonFile && jsonFile.download_url) {
            const jsonRes = await fetch(jsonFile.download_url, { ...cacheOption });
            if (jsonRes.ok) {
              const data = await jsonRes.json();
              if (Array.isArray(data) && data.length > 0) return data;
            }
          }

          // Scan image/pdf files in repository root
          const imageFiles: GitHubContentItem[] = contents.filter((c) =>
            /\.(png|jpg|jpeg|webp|pdf|svg)$/i.test(c.name)
          );

          if (imageFiles.length > 0) {
            return imageFiles.map((file, index) => ({
              id: `cert-${file.sha}`,
              title: formatTitle(file.name),
              issuer: "Verified Credential",
              date: "GitHub Verified",
              imageUrl: file.download_url || `https://raw.githubusercontent.com/${username}/${repoName}/main/${file.path}`,
              repoUrl: file.html_url,
              order: index + 1,
            }));
          }
        }
      }
    } catch (error) {
      console.warn(`Error querying certificates repository ${repoName}:`, error);
    }
  }

  return certificatesData;
}

// ==========================================
// 3. BLOG & ARTICLES (From GitHub Repository)
// ==========================================
export async function fetchGitHubBlogPosts(customUsername?: string): Promise<GitHubBlogPost[]> {
  const username = customUsername || process.env.GITHUB_USERNAME || "ZAndrie";
  const contentRepo = getContentRepoName();
  const repoCandidates = Array.from(new Set([contentRepo, "portfolio-contents"]));

  for (const repoName of repoCandidates) {
    try {
      // 1. Check blogs/ or blog/ subfolder first
      for (const subDir of ["blogs", "blog"]) {
        try {
          const subRes = await fetch(
            `https://api.github.com/repos/${username}/${repoName}/contents/${subDir}`,
            { headers: getHeaders(), next: { revalidate: 60 } }
          );
          if (subRes.ok) {
            const subContents: GitHubContentItem[] = await subRes.json();
            if (Array.isArray(subContents) && subContents.length > 0) {
              const mdFiles = subContents.filter((c) => /\.md$/i.test(c.name) && c.name.toLowerCase() !== "readme.md");
              if (mdFiles.length > 0) {
                const posts: GitHubBlogPost[] = [];
                for (const file of mdFiles) {
                  if (file.download_url) {
                    const mdRes = await fetch(file.download_url, { next: { revalidate: 60 } });
                    if (mdRes.ok) {
                      const rawText = await mdRes.text();
                      const slug = file.name.replace(/\.md$/i, "").toLowerCase();
                      const firstHeadingMatch = rawText.match(/^#\s+(.*)$/m);
                      const title = firstHeadingMatch ? firstHeadingMatch[1] : formatTitle(file.name);
                      const lines = rawText.split("\n").filter((l) => l.trim() && !l.startsWith("#"));
                      const excerpt = lines[0] ? lines[0].replace(/[*_#`[\]]/g, "").slice(0, 160) + "..." : "Read full article on GitHub.";

                      posts.push({
                        id: `post-${file.sha}`,
                        title,
                        slug,
                        excerpt,
                        content: simpleMarkdownToHtml(rawText),
                        coverImage: `https://opengraph.githubassets.com/1/${username}/${repoName}`,
                        published: true,
                        createdAt: new Date().toISOString(),
                        githubUrl: file.html_url,
                      });
                    }
                  }
                }
                if (posts.length > 0) return posts;
              }
            }
          }
        } catch {
          // continue
        }
      }

      const response = await fetch(
        `https://api.github.com/repos/${username}/${repoName}/contents`,
        {
          headers: getHeaders(),
          next: { revalidate: 60 },
        }
      );

      if (response.ok) {
        const contents: GitHubContentItem[] = await response.json();
        if (Array.isArray(contents) && contents.length > 0) {
          // Check for posts.json
          const jsonFile = contents.find((c) => c.name.toLowerCase() === "posts.json" || c.name.toLowerCase() === "articles.json");
          if (jsonFile && jsonFile.download_url) {
            const jsonRes = await fetch(jsonFile.download_url, { next: { revalidate: 60 } });
            if (jsonRes.ok) {
              const data = await jsonRes.json();
              if (Array.isArray(data) && data.length > 0) return data;
            }
          }

          // Scan markdown files
          const mdFiles = contents.filter((c) => /\.md$/i.test(c.name) && c.name.toLowerCase() !== "readme.md");

          if (mdFiles.length > 0) {
            const posts: GitHubBlogPost[] = [];

            for (const file of mdFiles) {
              if (file.download_url) {
                const mdRes = await fetch(file.download_url, { cache: "no-store" });
                if (mdRes.ok) {
                  const rawText = await mdRes.text();
                  const slug = file.name.replace(/\.md$/i, "").toLowerCase();
                  const firstHeadingMatch = rawText.match(/^#\s+(.*)$/m);
                  const title = firstHeadingMatch ? firstHeadingMatch[1] : formatTitle(file.name);

                  // Extract first paragraph for excerpt
                  const lines = rawText.split("\n").filter((l) => l.trim() && !l.startsWith("#"));
                  const excerpt = lines[0] ? lines[0].replace(/[*_#`[\]]/g, "").slice(0, 160) + "..." : "Read full article on GitHub.";

                  posts.push({
                    id: `post-${file.sha}`,
                    title,
                    slug,
                    excerpt,
                    content: simpleMarkdownToHtml(rawText),
                    coverImage: `https://opengraph.githubassets.com/1/${username}/${repoName}`,
                    published: true,
                    createdAt: new Date().toISOString(),
                    githubUrl: file.html_url,
                  });
                }
              }
            }

            if (posts.length > 0) return posts;
          }

          return [];
        }
      }
    } catch (error) {
      console.warn(`Error querying blog repository ${repoName}:`, error);
    }
  }

  return [];
}

export async function fetchGitHubBlogPost(slug: string, customUsername?: string): Promise<GitHubBlogPost | undefined> {
  const posts = await fetchGitHubBlogPosts(customUsername);
  return posts.find((p) => p.slug.toLowerCase() === slug.toLowerCase() && p.published);
}

// Q1 React/GSAP Mini-Projects (Required for Portfolio v1 Foundation)
export function getQ1Projects(): GitHubProject[] {
  return [
    {
      id: "q1-proj-1",
      title: "GSAP Interactive Showcase",
      category: "React / GSAP",
      subtitle: "A modern React web portfolio featuring custom GSAP timeline entrance animations, hover transforms, and dynamic particle effects.",
      imageUrl: "/download/Landing page.jpg",
      projectUrl: "https://website-portfolio-murex-eight.vercel.app",
      githubUrl: "https://github.com/ZAndrie/z-andrie",
      stars: 1,
      language: "React",
      topics: ["React", "GSAP", "Tailwind CSS"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      order: 1,
    },
    {
      id: "q1-proj-2",
      title: "ScrollTrigger Product Experience",
      category: "React / GSAP",
      subtitle: "Interactive modern web showcase utilizing GSAP ScrollTrigger for pinned animations, scrub effects, and smooth card transitions.",
      imageUrl: "/download/Webdesign.jpg",
      projectUrl: "https://website-portfolio-murex-eight.vercel.app/works",
      githubUrl: "https://github.com/ZAndrie",
      stars: 0,
      language: "React",
      topics: ["React", "GSAP ScrollTrigger", "CSS Modules"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      order: 2,
    },
    {
      id: "q1-proj-3",
      title: "Motion UI Animated Cards",
      category: "React / GSAP",
      subtitle: "Dynamic card and dashboard interface with orchestrated GSAP stagger animations, responsive grid layouts, and interactive state.",
      imageUrl: "/download/Apps.jpg",
      projectUrl: "https://website-portfolio-murex-eight.vercel.app/expertise",
      githubUrl: "https://github.com/ZAndrie",
      stars: 0,
      language: "React",
      topics: ["React", "GSAP", "JavaScript"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      order: 3,
    },
  ];
}

// Fallbacks
function getFallbackProjects(): GitHubProject[] {
  return [
    ...getQ1Projects(),
    {
      id: "gh-fallback-1",
      title: "Library Booking System",
      category: "PHP / Blade",
      subtitle: "Full-stack reservation and booking system built with Blade and PHP.",
      imageUrl: "https://opengraph.githubassets.com/1/ZAndrie/Library-BookingSystem",
      projectUrl: "https://github.com/ZAndrie/Library-BookingSystem",
      githubUrl: "https://github.com/ZAndrie/Library-BookingSystem",
      stars: 0,
      language: "Blade",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      order: 4,
    },
    {
      id: "gh-fallback-2",
      title: "Laptop Borrowing System",
      category: "JavaScript",
      subtitle: "Device inventory and reservation management platform.",
      imageUrl: "https://opengraph.githubassets.com/1/ZAndrie/Laptop-Borrowing-System",
      projectUrl: "https://github.com/ZAndrie/Laptop-Borrowing-System",
      githubUrl: "https://github.com/ZAndrie/Laptop-Borrowing-System",
      stars: 0,
      language: "JavaScript",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      order: 5,
    },
    {
      id: "gh-fallback-3",
      title: "VaxCare",
      category: "TypeScript",
      subtitle: "Healthcare and vaccination management web application.",
      imageUrl: "https://opengraph.githubassets.com/1/ZAndrie/VaxCare",
      projectUrl: "https://github.com/ZAndrie/VaxCare",
      githubUrl: "https://github.com/ZAndrie/VaxCare",
      stars: 0,
      language: "TypeScript",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      order: 6,
    },
    {
      id: "gh-fallback-4",
      title: "Emblemize AI",
      category: "Python / AI",
      subtitle: "AI application development project with emerging technologies.",
      imageUrl: "https://opengraph.githubassets.com/1/ZAndrie/EmblemizeAI",
      projectUrl: "https://github.com/ZAndrie/EmblemizeAI",
      githubUrl: "https://github.com/ZAndrie/EmblemizeAI",
      stars: 0,
      language: "Python",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      order: 7,
    },
  ];
}

// ==========================================
// 4. EXPERTISE (From GitHub Repository)
// ==========================================
export async function fetchGitHubExpertise(customUsername?: string, bypassCache: boolean = false): Promise<GitHubExpertiseItem[]> {
  const username = customUsername || process.env.GITHUB_USERNAME || "ZAndrie";
  const contentRepo = getContentRepoName();
  const repoCandidates = Array.from(new Set([contentRepo, "portfolio-contents"]));
  const cacheOption = bypassCache ? { cache: "no-store" as const } : { next: { revalidate: 60 } };

  // Fast direct raw fetch without GitHub API rate limits
  try {
    const rawRes = await fetch(
      `https://raw.githubusercontent.com/${username}/portfolio-contents/main/expertise/expertise.json`,
      cacheOption
    );
    if (rawRes.ok) {
      const data = await rawRes.json();
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch {
    // continue
  }

  for (const repoName of repoCandidates) {
    try {
      // 1. Check expertise/ subfolder first
      try {
        const subRes = await fetch(
          `https://api.github.com/repos/${username}/${repoName}/contents/expertise`,
          { headers: getHeaders(), ...cacheOption }
        );
        if (subRes.ok) {
          const subContents: GitHubContentItem[] = await subRes.json();
          if (Array.isArray(subContents)) {
            const jsonFile = subContents.find(
              (c) =>
                c.name.toLowerCase() === "expertise.json" ||
                c.name.toLowerCase() === "data.json" ||
                c.name.toLowerCase() === "resume.json"
            );
            if (jsonFile && jsonFile.download_url) {
              const jsonRes = await fetch(jsonFile.download_url, { ...cacheOption });
              if (jsonRes.ok) {
                const data = await jsonRes.json();
                if (Array.isArray(data)) return data;
              }
            }
          }
        }
      } catch {
        // continue
      }

      // 2. Check root
      const response = await fetch(
        `https://api.github.com/repos/${username}/${repoName}/contents`,
        {
          headers: getHeaders(),
          ...cacheOption,
        }
      );

      if (response.ok) {
        const contents: GitHubContentItem[] = await response.json();
        if (Array.isArray(contents)) {
          const jsonFile = contents.find(
            (c) =>
              c.name.toLowerCase() === "expertise.json" ||
              c.name.toLowerCase() === "data.json" ||
              c.name.toLowerCase() === "resume.json"
          );

          if (jsonFile && jsonFile.download_url) {
            const jsonRes = await fetch(jsonFile.download_url, { ...cacheOption });
            if (jsonRes.ok) {
              const data = await jsonRes.json();
              if (Array.isArray(data)) return data;
            }
          }
        }
      }
    } catch (err) {
      console.error(`Error fetching expertise from repo ${repoName}:`, err);
    }
  }

  return getDefaultExpertiseItems();
}

function getDefaultExpertiseItems(): GitHubExpertiseItem[] {
  return [
    {
      id: "exp-1",
      category: "skills",
      title: "UI/UX Design & Prototyping",
      subtitle: "Figma, User Flows, Design Systems & High-Fidelity Wireframes",
      year: "Specialized",
      percentage: "100%",
      order: 1,
    },
    {
      id: "exp-2",
      category: "skills",
      title: "Quality Assurance & Systems Testing",
      subtitle: "Test Case Design, Functionality Testing, UI Auditing & QA",
      year: "Proficient",
      percentage: "95%",
      order: 2,
    },
    {
      id: "exp-3",
      category: "skills",
      title: "React 19 & Next.js 16 (App Router)",
      subtitle: "Modern Component Architecture, Server Components & Hooks",
      year: "Current Focus",
      percentage: "95%",
      order: 3,
    },
    {
      id: "exp-4",
      category: "skills",
      title: "Tailwind CSS v4 & GSAP Animations",
      subtitle: "ScrollTrigger, Timeline Choreography & Micro-Interactions",
      year: "Core Stack",
      percentage: "90%",
      order: 4,
    },
    {
      id: "exp-5",
      category: "skills",
      title: "PHP & Laravel Web Framework",
      subtitle: "MVC Architecture, Blade Templates, Database Migrations",
      year: "Backend",
      percentage: "85%",
      order: 5,
    },
    {
      id: "exp-6",
      category: "skills",
      title: "Cybersecurity & Cisco Network Defense",
      subtitle: "Endpoint Security, Threat Management, Device Configuration",
      year: "Certified",
      percentage: "90%",
      order: 6,
    },
    {
      id: "exp-7",
      category: "education",
      title: "BS Information Technology",
      subtitle: "Cor Jesu College • Specializing in Software & Full-Stack Systems",
      year: "2023 — 2027",
      percentage: "100%",
      order: 7,
    },
    {
      id: "exp-8",
      category: "education",
      title: "Senior High School (TVL / ICT)",
      subtitle: "Cor Jesu College • Information and Communications Technology",
      year: "2021 — 2023",
      percentage: "100%",
      order: 8,
    },
    {
      id: "exp-9",
      category: "education",
      title: "Junior High School",
      subtitle: "Digos City National High School",
      year: "2017 — 2021",
      percentage: "100%",
      order: 9,
    },
    {
      id: "exp-10",
      category: "experience",
      title: "Student Assistant",
      subtitle: "Cor Jesu College • IT Facilities, Lab Support & Digital Inventory",
      year: "2023 — 2027",
      percentage: "100%",
      order: 10,
    },
  ];
}

// ==========================================
// 5. AFFILIATES & POSITIONS (From GitHub Repository)
// ==========================================
export async function fetchGitHubAffiliates(
  customUsername?: string,
  bypassCache: boolean = false,
  useFallback: boolean = true
): Promise<GitHubAffiliateItem[]> {
  const username = customUsername || process.env.GITHUB_USERNAME || "ZAndrie";
  const contentRepo = getContentRepoName();
  const repoCandidates = Array.from(new Set([contentRepo, "portfolio-contents"]));
  const cacheOption = bypassCache ? { cache: "no-store" as const } : { next: { revalidate: 60 } };

  const normalizeItems = (raw: unknown[]): GitHubAffiliateItem[] =>
    raw
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
      .map((item, idx) => ({
        id: String(item.id || `aff-${idx + 1}`),
        organization: String(item.organization || item.affiliate || item.institution || ""),
        position: String(item.position || item.role || item.title || ""),
        period: String(item.period || item.year || item.tenure || ""),
        location: item.location ? String(item.location) : undefined,
        description: item.description
          ? String(item.description)
          : item.desc
          ? String(item.desc)
          : undefined,
        url: item.url ? String(item.url) : undefined,
        status: item.status ? String(item.status) : undefined,
        order: typeof item.order === "number" ? item.order : idx + 1,
      }))
      .filter((item) => item.organization.trim() !== "" || item.position.trim() !== "")
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

  // 1. Fast direct raw fetch from ZAndrie/portfolio-contents/affiliates/affiliates.json
  try {
    const rawRes = await fetch(
      `https://raw.githubusercontent.com/${username}/portfolio-contents/main/affiliates/affiliates.json`,
      cacheOption
    );
    if (rawRes.ok) {
      const data = await rawRes.json();
      if (Array.isArray(data)) {
        const normalized = normalizeItems(data);
        if (normalized.length > 0 || !useFallback) return normalized;
      }
    }
  } catch {
    // continue to API fallback
  }

  // 2. Fallback to GitHub Contents API (supports affiliates/ subfolder or root JSON)
  for (const repoName of repoCandidates) {
    try {
      try {
        const subRes = await fetch(
          `https://api.github.com/repos/${username}/${repoName}/contents/affiliates`,
          { headers: getHeaders(), ...cacheOption }
        );
        if (subRes.ok) {
          const subContents: GitHubContentItem[] = await subRes.json();
          if (Array.isArray(subContents)) {
            const jsonFile = subContents.find(
              (c) =>
                c.name.toLowerCase() === "affiliates.json" ||
                c.name.toLowerCase() === "affiliations.json" ||
                c.name.toLowerCase() === "data.json"
            );
            if (jsonFile && jsonFile.download_url) {
              const jsonRes = await fetch(jsonFile.download_url, { ...cacheOption });
              if (jsonRes.ok) {
                const data = await jsonRes.json();
                if (Array.isArray(data)) {
                  const normalized = normalizeItems(data);
                  if (normalized.length > 0 || !useFallback) return normalized;
                }
              }
            }
          }
        }
      } catch {
        // continue
      }

      const rootRes = await fetch(
        `https://api.github.com/repos/${username}/${repoName}/contents`,
        { headers: getHeaders(), ...cacheOption }
      );
      if (rootRes.ok) {
        const contents: GitHubContentItem[] = await rootRes.json();
        if (Array.isArray(contents)) {
          const jsonFile = contents.find(
            (c) =>
              c.name.toLowerCase() === "affiliates.json" ||
              c.name.toLowerCase() === "affiliations.json"
          );
          if (jsonFile && jsonFile.download_url) {
            const jsonRes = await fetch(jsonFile.download_url, { ...cacheOption });
            if (jsonRes.ok) {
              const data = await jsonRes.json();
              if (Array.isArray(data)) {
                const normalized = normalizeItems(data);
                if (normalized.length > 0 || !useFallback) return normalized;
              }
            }
          }
        }
      }
    } catch (err) {
      console.error(`Error fetching affiliates from repo ${repoName}:`, err);
    }
  }

  return useFallback ? getDefaultAffiliateItems() : [];
}

function getDefaultAffiliateItems(): GitHubAffiliateItem[] {
  return [
    {
      id: "aff-default-1",
      organization: "Cor Jesu College — IT Laboratories",
      position: "IT Lab Student Assistant",
      period: "2023 — 2027",
      location: "Digos City, Philippines",
      description:
        "Supporting campus computing facilities, maintaining workstation readiness, and assisting BSIT students across laboratory sessions.",
      status: "Active",
      order: 1,
    },
  ];
}

