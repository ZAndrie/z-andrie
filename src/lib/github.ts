import { certificatesData } from "@/data/certificates";
import { sanitizeBlogHtml } from "@/lib/sanitize";
import { toSafeImageUrl } from "@/lib/urlSafety";
import {
  CACHE_TAGS,
  DEFAULT_REVALIDATE_SECONDS,
  fetchFromOriginPool,
  getGitHubFileMirrors,
  mapWithConcurrency,
} from "@/lib/originPool";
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
  ownership?: "owner" | "collaborator";
  position?: string;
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
  rawContent?: string;
  category?: string;
  coverImage?: string | null;
  published: boolean;
  createdAt: string;
  githubUrl?: string;
  filePath?: string;
  sha?: string;
  repoName?: string;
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

export interface GitHubMessageItem {
  id: string;
  name: string;
  email: string;
  message: string;
  status: "unread" | "read" | "replied" | "archived";
  notes?: string;
  createdAt: string;
  updatedAt?: string;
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
    if (
      ["fullstack", "frontend", "backend", "web", "ai", "machine-learning", "mobile"].includes(
        topTopic
      )
    ) {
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

interface ParsedFrontmatter {
  meta: Record<string, string>;
  body: string;
}

/**
 * Parse YAML frontmatter safely (supports both LF and Windows CRLF line endings,
 * quoted or unquoted scalar values, and escaped quotes from sanitizeYamlString).
 */
export function parseMarkdownFrontmatter(rawText: string): ParsedFrontmatter {
  const normalized = rawText.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\s*\n([\s\S]*?)\n---(?:\s*\n|$)/);
  if (!match) {
    return { meta: {}, body: normalized };
  }

  const yamlBlock = match[1];
  const body = normalized.slice(match[0].length);
  const meta: Record<string, string> = {};

  for (const line of yamlBlock.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx === -1) continue;

    const key = trimmed.slice(0, colonIdx).trim();
    let val = trimmed.slice(colonIdx + 1).trim();

    // Unquote double-quoted or single-quoted YAML scalars
    if (
      (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
      (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
    ) {
      val = val.slice(1, -1);
      val = val.replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    }

    if (key) {
      meta[key] = val;
      meta[key.toLowerCase()] = val;
    }
  }

  return { meta, body };
}

function stripTagsAndMarkdown(text: string): string {
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#*_`>~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function resolveCoverImageUrl(
  rawCover: string | undefined,
  body: string,
  username: string,
  repoName: string,
  filePath?: string
): string | null {
  let candidate = (rawCover || "").trim();

  // If no explicit frontmatter cover, check for the first inline HTML <img> or Markdown ![]()
  if (!candidate) {
    const htmlImgMatch = body.match(/<img[^>]+src=["']([^"']+)["']/i);
    const mdImgMatch = body.match(/!\[[^\]]*\]\(([^)\s]+)\)/);
    candidate = (htmlImgMatch?.[1] || mdImgMatch?.[1] || "").trim();
  }

  if (!candidate) return null;

  // Resolve relative image filenames inside the GitHub content repo (e.g. "./cover.png" or "images/cover.jpg")
  if (!/^https?:\/\//i.test(candidate) && !candidate.startsWith("/")) {
    const cleanRel = candidate.replace(/^\.\//, "").replace(/^\/+/, "");
    const parentDir = filePath && filePath.includes("/")
      ? filePath.slice(0, filePath.lastIndexOf("/"))
      : "";
    const resolvedPath = parentDir && !cleanRel.startsWith(`${parentDir}/`)
      ? `${parentDir}/${cleanRel}`
      : cleanRel;
    candidate = `https://raw.githubusercontent.com/${username}/${repoName}/main/${resolvedPath}`;
  }

  return toSafeImageUrl(candidate);
}

// Convert markdown OR rich HTML body (after frontmatter is stripped) into clean sanitized HTML
function renderBlogBodyToHtml(bodyWithoutFrontmatter: string): string {
  const trimmedBody = bodyWithoutFrontmatter.trim();
  if (!trimmedBody) return "";

  // Rich HTML written by Quill / ClassicEditor (preserve structure without injecting stray <br /> tags)
  if (/^<(p|h[1-6]|div|ul|ol|blockquote|figure|section|article|table|img)\b/i.test(trimmedBody)) {
    return sanitizeBlogHtml(trimmedBody);
  }

  const html = trimmedBody
    // Headers
    .replace(/^### (.*$)/gim, "<h3>$1</h3>")
    .replace(/^## (.*$)/gim, "<h2>$1</h2>")
    .replace(/^# (.*$)/gim, "<h1>$1</h1>")
    // Blockquotes
    .replace(/^\> (.*$)/gim, "<blockquote>$1</blockquote>")
    // Bold / Italic
    .replace(/\*\*(.*?)\*\*/gim, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/gim, "<em>$1</em>")
    // Images
    .replace(/!\[(.*?)\]\((.*?)\)/gim, '<img alt="$1" src="$2" class="my-6" />')
    // Links
    .replace(
      /\[(.*?)\]\((.*?)\)/gim,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    )
    // Unordered lists
    .replace(/^\- (.*$)/gim, "<li>$1</li>")
    .replace(/^\* (.*$)/gim, "<li>$1</li>")
    // Paragraphs
    .split(/\n{2,}/)
    .map((paragraph) => {
      const trimmed = paragraph.trim();
      if (!trimmed) return "";
      if (
        trimmed.startsWith("<h") ||
        trimmed.startsWith("<blockquote") ||
        trimmed.startsWith("<li") ||
        trimmed.startsWith("<img") ||
        trimmed.startsWith("<p") ||
        trimmed.startsWith("<ul") ||
        trimmed.startsWith("<ol")
      ) {
        return trimmed;
      }
      return `<p class="mb-6 leading-relaxed">${trimmed.replace(/\n/g, "<br />")}</p>`;
    })
    .join("\n");

  return sanitizeBlogHtml(html);
}

function parseBlogMarkdownFile(
  rawText: string,
  file: Pick<GitHubContentItem, "name" | "sha" | "html_url" | "path">,
  username: string,
  repoName: string
): GitHubBlogPost {
  const { meta, body } = parseMarkdownFrontmatter(rawText);
  const slug = file.name.replace(/\.md$/i, "").toLowerCase();

  const firstHeadingMatch = body.match(/^#\s+(.*)$/m);
  const title = (meta.title || firstHeadingMatch?.[1] || formatTitle(file.name)).trim();

  // Clean excerpt: prefer YAML frontmatter excerpt, else derive cleanly from body text (never "---")
  let excerpt = (meta.excerpt || meta.summary || meta.description || "").trim();
  if (!excerpt) {
    const cleanBodyText = stripTagsAndMarkdown(body);
    excerpt = cleanBodyText
      ? cleanBodyText.slice(0, 175) + (cleanBodyText.length > 175 ? "…" : "")
      : "Read full article.";
  }

  // Parse coverImage cleanly from frontmatter (with fallback to first body image, never repo OG card)
  const rawCover = meta.coverimage || meta.cover || meta.image || meta.thumbnail || "";
  const coverImage = resolveCoverImageUrl(rawCover, body, username, repoName, file.path);

  // Parse published flag (defaults to true unless frontmatter explicitly says false)
  const publishedRaw = (meta.published ?? "").toLowerCase().trim();
  const published = publishedRaw === "false" || publishedRaw === "0" ? false : true;

  // Parse date safely from frontmatter
  let createdAt = new Date().toISOString();
  if (meta.date) {
    const parsedDate = new Date(meta.date);
    if (!Number.isNaN(parsedDate.getTime())) {
      createdAt = parsedDate.toISOString();
    }
  }

  return {
    id: `post-${file.sha}`,
    title,
    slug,
    excerpt,
    content: renderBlogBodyToHtml(body),
    rawContent: body.trim(),
    category: meta.category || "Devlog",
    coverImage,
    published,
    createdAt,
    githubUrl: file.html_url,
    filePath: file.path,
    sha: file.sha,
    repoName,
  };
}

function getHeaders(noCache: boolean = false): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "ZAndrie-Portfolio",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  if (noCache) {
    headers["Cache-Control"] = "no-cache";
    headers["Pragma"] = "no-cache";
  }
  return headers;
}

export function getContentRepoName(): string {
  return process.env.GITHUB_CONTENT_REPO || "portfolio-contents";
}

// ==========================================
// 1. PROJECTS (Load-Balanced Mirrors + Bounded Concurrency)
// ==========================================
export async function fetchGitHubProjects(
  customUsername?: string,
  bypassCache: boolean = false,
  includeHidden: boolean = false
): Promise<GitHubProject[]> {
  const username = customUsername || process.env.GITHUB_USERNAME || "ZAndrie";
  const contentRepo = getContentRepoName();
  const cacheOption = bypassCache
    ? { cache: "no-store" as const }
    : { next: { revalidate: DEFAULT_REVALIDATE_SECONDS, tags: [CACHE_TAGS.portfolio, CACHE_TAGS.projects] } };

  try {
    // 1. Fetch custom projects / overrides live from GitHub so Admin updates appear immediately
    let customProjects: any[] = bypassCache
      ? []
      : (await fetchFromOriginPool<any[]>(
          `projects-json:${username}:${contentRepo}`,
          [
            ...getGitHubFileMirrors(username, contentRepo, "projects/projects.json"),
            ...(contentRepo !== "portfolio-contents"
              ? getGitHubFileMirrors(username, "portfolio-contents", "projects/projects.json")
              : []),
          ],
          async (res) => {
            const parsed = await res.json();
            return Array.isArray(parsed) ? parsed : null;
          },
          {
            bypassCache: false,
            live: true,
            tags: [CACHE_TAGS.portfolio, CACHE_TAGS.projects],
          }
        )) || [];

    // Fallback to GitHub Contents API ONLY if mirrors did not return projects.json
    if (customProjects.length === 0) {
      const repoCandidates = Array.from(new Set([contentRepo, "portfolio-contents"]));
      for (const cRepo of repoCandidates) {
        for (const jPath of ["projects/projects.json", "projects.json"]) {
          try {
            const res = await fetch(
              `https://api.github.com/repos/${username}/${cRepo}/contents/${jPath}`,
              { headers: getHeaders(true), cache: "no-store", signal: AbortSignal.timeout(6500) }
            );
            if (res.ok) {
              const data = await res.json();
              if (data.content) {
                const parsed = JSON.parse(Buffer.from(data.content, "base64").toString("utf-8"));
                if (Array.isArray(parsed)) {
                  customProjects = parsed;
                  break;
                }
              } else if (data.download_url) {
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
    }

    // 2. Fetch live public repositories from GitHub (singleflight coalesced + stale-while-error)
    const repos =
      (await fetchFromOriginPool<RawGitHubRepo[]>(
        `github-repos:${username}`,
        [`https://api.github.com/users/${username}/repos?sort=pushed&per_page=100`],
        async (res) => {
          const parsed = await res.json();
          return Array.isArray(parsed) ? parsed : null;
        },
        {
          bypassCache,
          headers: getHeaders(),
          tags: [CACHE_TAGS.portfolio, CACHE_TAGS.projects],
        }
      )) || [];

    const contentRepoLower = contentRepo.toLowerCase();
    const excludedRepos = new Set([
      contentRepoLower,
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
    ]);

    const projectRepos = repos.filter((repo) => {
      const repoNameLower = repo.name.toLowerCase();
      if (excludedRepos.has(repoNameLower)) return false;
      if (repoNameLower === username.toLowerCase() && repo.size < 50 && !repo.description) {
        return false;
      }
      return !repo.private && !repo.fork;
    });

    const localHiddenIds = getLocalHiddenProjectIds();

    // 3. Resolve repo preview images with bounded concurrency (max 4) & skip repos already overridden
    const resolvedRepoProjects = await mapWithConcurrency(projectRepos, 4, async (repo, index) => {
      const defaultTitle = formatTitle(repo.name);
      const defaultCategory = determineCategory(repo.language, repo.topics);
      const defaultSubtitle =
        repo.description ||
        (repo.language
          ? `${repo.language} project featuring interactive design and robust system architecture.`
          : `Project repository developed by ${username}.`);

      const override = customProjects.find(
        (cp: any) =>
          cp.id === `gh-${repo.id}` ||
          (cp.githubUrl && cp.githubUrl.toLowerCase() === repo.html_url.toLowerCase())
      );

      let imageUrl =
        override?.imageUrl || `https://opengraph.githubassets.com/1/${username}/${repo.name}`;

      // Only query /repos/{user}/{repo}/contents if no custom imageUrl override is set
      if (!override?.imageUrl) {
        try {
          const files = await fetchFromOriginPool<GitHubContentItem[]>(
            `repo-contents:${username}:${repo.name}`,
            [`https://api.github.com/repos/${username}/${repo.name}/contents`],
            async (res) => {
              const parsed = await res.json();
              return Array.isArray(parsed) ? parsed : null;
            },
            {
              // Keep secondary repo cover-image lookup cached (10m) even on Admin views;
              // projects.json overrides remain strictly uncached for instant CRUD updates.
              bypassCache: false,
              headers: getHeaders(),
              revalidate: 600,
              tags: [CACHE_TAGS.portfolio, CACHE_TAGS.projects],
              timeoutMs: 3500,
            }
          );

          if (files && files.length > 0) {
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
              const generalImage = imageFiles.find(
                (f) => !/training|history|loss|epoch|metric|confusion|roc|curve/i.test(f.name)
              );

              const preferred = explicitCover || repoMatch || generalImage;
              if (preferred) {
                imageUrl =
                  preferred.download_url ||
                  `https://raw.githubusercontent.com/${username}/${repo.name}/${repo.default_branch || "main"}/${preferred.path}`;
              }
            }
          }
        } catch {
          // Keep OpenGraph fallback
        }
      }

      const isHidden =
        Boolean(override?.hidden) ||
        localHiddenIds.has(`gh-${repo.id}`) ||
        localHiddenIds.has(repo.name) ||
        localHiddenIds.has(String(repo.id));

      const normalizedOwnership: "owner" | "collaborator" =
        String(override?.ownership || "").trim().toLowerCase() === "collaborator"
          ? "collaborator"
          : "owner";
      const normalizedPosition =
        typeof override?.position === "string" && override.position.trim()
          ? override.position.trim()
          : undefined;

      return {
        id: `gh-${repo.id}`,
        title: override?.title || defaultTitle,
        category: override?.category || defaultCategory,
        subtitle: override?.subtitle || defaultSubtitle,
        imageUrl,
        projectUrl:
          override?.projectUrl !== undefined && override?.projectUrl !== ""
            ? override.projectUrl
            : repo.homepage || repo.html_url,
        githubUrl: override?.githubUrl || repo.html_url,
        ownership: normalizedOwnership,
        position: normalizedPosition,
        stars: repo.stargazers_count || 0,
        language: repo.language || undefined,
        topics: repo.topics || [],
        createdAt: repo.created_at,
        updatedAt: override?.updatedAt || repo.pushed_at || repo.updated_at,
        order: override?.order !== undefined ? override.order : index + 1,
        hidden: isHidden,
      };
    });

    // 4. Standalone added projects (created via admin panel not mapped to a raw repo)
    const standaloneProjects: GitHubProject[] = customProjects
      .filter(
        (cp: any) =>
          !projectRepos.some(
            (repo) =>
              cp.id === `gh-${repo.id}` ||
              (cp.githubUrl && cp.githubUrl.toLowerCase() === repo.html_url.toLowerCase())
          )
      )
      .map((cp: any, idx: number) => ({
        id: cp.id || `proj-${Date.now()}-${idx}`,
        title: cp.title || "Custom Project",
        category: cp.category || "Web Development",
        subtitle: cp.subtitle || "",
        imageUrl:
          cp.imageUrl ||
          "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&q=80&w=1200",
        projectUrl: cp.projectUrl || "",
        githubUrl: cp.githubUrl || "",
        ownership:
          String(cp.ownership || "").trim().toLowerCase() === "collaborator"
            ? "collaborator"
            : "owner",
        position:
          typeof cp.position === "string" && cp.position.trim() ? cp.position.trim() : undefined,
        stars: cp.stars || 0,
        language: cp.language || undefined,
        topics: cp.topics || [],
        createdAt: cp.createdAt || new Date().toISOString(),
        updatedAt: cp.updatedAt || new Date().toISOString(),
        order: cp.order !== undefined ? cp.order : resolvedRepoProjects.length + idx + 1,
        hidden: Boolean(cp.hidden) || localHiddenIds.has(cp.id),
      }));

    const allProjects = [...resolvedRepoProjects, ...standaloneProjects];
    allProjects.sort((a, b) => {
      const aHidden = a.hidden ? 1 : 0;
      const bHidden = b.hidden ? 1 : 0;
      if (aHidden !== bHidden) return aHidden - bHidden;
      return (a.order ?? 99) - (b.order ?? 99);
    });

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
// 2. CERTIFICATES (Load-Balanced CDN Mirrors + API Fallback)
// ==========================================
export async function fetchGitHubCertificates(
  customUsername?: string,
  bypassCache: boolean = false
): Promise<GitHubCertificate[]> {
  const username = customUsername || process.env.GITHUB_USERNAME || "ZAndrie";
  const contentRepo = getContentRepoName();
  const repoCandidates = Array.from(new Set([contentRepo, "portfolio-contents"]));
  const cacheOption = bypassCache
    ? { cache: "no-store" as const }
    : { next: { revalidate: DEFAULT_REVALIDATE_SECONDS, tags: [CACHE_TAGS.portfolio, CACHE_TAGS.certificates] } };

  // Live fetch from GitHub Contents API (with resilient fallback) so Admin certificate updates appear immediately
  if (!bypassCache) {
    const mirrorCerts = await fetchFromOriginPool<GitHubCertificate[]>(
      `certificates-json:${username}:${contentRepo}`,
      [
        ...getGitHubFileMirrors(username, contentRepo, "certificates/certificates.json"),
        ...(contentRepo !== "portfolio-contents"
          ? getGitHubFileMirrors(username, "portfolio-contents", "certificates/certificates.json")
          : []),
      ],
      async (res) => {
        const data = await res.json();
        return Array.isArray(data) && data.length > 0 ? data : null;
      },
      {
        bypassCache: false,
        live: true,
        tags: [CACHE_TAGS.portfolio, CACHE_TAGS.certificates],
      }
    );
    if (mirrorCerts) return mirrorCerts;
  }

  for (const repoName of repoCandidates) {
    try {
      if (bypassCache) {
        for (const jPath of ["certificates/certificates.json", "certificates.json"]) {
          try {
            const directRes = await fetch(
              `https://api.github.com/repos/${username}/${repoName}/contents/${jPath}`,
              { headers: getHeaders(true), cache: "no-store", signal: AbortSignal.timeout(6500) }
            );
            if (directRes.ok) {
              const jsonData = await directRes.json();
              if (jsonData?.content) {
                const decoded = JSON.parse(Buffer.from(jsonData.content, "base64").toString("utf-8"));
                if (Array.isArray(decoded)) return decoded;
              }
            }
          } catch {
            // continue
          }
        }
      }
      try {
        const subfolderRes = await fetch(
          `https://api.github.com/repos/${username}/${repoName}/contents/certificates`,
          { headers: getHeaders(), ...cacheOption, signal: AbortSignal.timeout(6500) }
        );
        if (subfolderRes.ok) {
          const subContents: GitHubContentItem[] = await subfolderRes.json();
          if (Array.isArray(subContents)) {
            const jsonFile = subContents.find(
              (c) =>
                c.name.toLowerCase() === "certificates.json" ||
                c.name.toLowerCase() === "data.json"
            );
            if (jsonFile && jsonFile.download_url) {
              const jsonRes = await fetch(jsonFile.download_url, { ...cacheOption });
              if (jsonRes.ok) {
                const data = await jsonRes.json();
                if (Array.isArray(data) && data.length > 0) return data;
              }
            }

            const imageFiles = subContents.filter((c) =>
              /\.(png|jpg|jpeg|webp|pdf|svg)$/i.test(c.name)
            );
            if (imageFiles.length > 0) {
              return imageFiles.map((file, index) => ({
                id: `cert-${file.sha}`,
                title: formatTitle(file.name),
                issuer: "Verified Credential",
                date: "GitHub Verified",
                imageUrl:
                  file.download_url ||
                  `https://raw.githubusercontent.com/${username}/${repoName}/main/${file.path}`,
                repoUrl: file.html_url,
                order: index + 1,
              }));
            }
          }
        }
      } catch {
        // proceed to root check
      }

      const response = await fetch(
        `https://api.github.com/repos/${username}/${repoName}/contents`,
        { headers: getHeaders(), ...cacheOption, signal: AbortSignal.timeout(6500) }
      );

      if (response.ok) {
        const contents: GitHubContentItem[] = await response.json();
        if (Array.isArray(contents)) {
          const jsonFile = contents.find(
            (c) =>
              c.name.toLowerCase() === "certificates.json" || c.name.toLowerCase() === "data.json"
          );
          if (jsonFile && jsonFile.download_url) {
            const jsonRes = await fetch(jsonFile.download_url, { ...cacheOption });
            if (jsonRes.ok) {
              const data = await jsonRes.json();
              if (Array.isArray(data) && data.length > 0) return data;
            }
          }

          const imageFiles = contents.filter((c) =>
            /\.(png|jpg|jpeg|webp|pdf|svg)$/i.test(c.name)
          );
          if (imageFiles.length > 0) {
            return imageFiles.map((file, index) => ({
              id: `cert-${file.sha}`,
              title: formatTitle(file.name),
              issuer: "Verified Credential",
              date: "GitHub Verified",
              imageUrl:
                file.download_url ||
                `https://raw.githubusercontent.com/${username}/${repoName}/main/${file.path}`,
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
// 3. BLOG & ARTICLES (Frontmatter + Cover Image + Bounded Concurrency)
// ==========================================
export async function fetchGitHubBlogPosts(
  customUsername?: string,
  bypassCache: boolean = false,
  includeDrafts: boolean = false
): Promise<GitHubBlogPost[]> {
  const username = customUsername || process.env.GITHUB_USERNAME || "ZAndrie";
  const contentRepo = getContentRepoName();
  const repoCandidates = Array.from(new Set([contentRepo, "portfolio-contents"]));

  const loadMarkdownBatch = async (
    files: GitHubContentItem[],
    repoName: string
  ): Promise<GitHubBlogPost[]> => {
    const resolved = await mapWithConcurrency(files, 4, async (file) => {
      let rawText: string | null = null;

      if (bypassCache) {
        // Direct GitHub Contents API avoids CDN edge lag right after Admin edits
        try {
          const encodedPath = file.path
            .split("/")
            .map((s) => encodeURIComponent(s))
            .join("/");
          const apiRes = await fetch(
            `https://api.github.com/repos/${username}/${repoName}/contents/${encodedPath}`,
            { headers: getHeaders(), cache: "no-store", signal: AbortSignal.timeout(6500) }
          );
          if (apiRes.ok) {
            const payload = await apiRes.json();
            if (payload?.content) {
              rawText = Buffer.from(payload.content, "base64").toString("utf-8");
            }
          }
        } catch {
          // fallback below
        }
      }

      if (!rawText) {
        const mirrorUrls = bypassCache
          ? [
              file.download_url ||
                `https://raw.githubusercontent.com/${username}/${repoName}/main/${file.path}`,
            ]
          : [
              ...getGitHubFileMirrors(username, repoName, file.path),
              ...(file.download_url ? [file.download_url] : []),
            ];

        rawText = await fetchFromOriginPool<string>(
          `blog-md:${username}:${repoName}:${file.path}:${file.sha}`,
          mirrorUrls,
          async (res) => {
            const text = await res.text();
            return text ? text : null;
          },
          {
            bypassCache,
            live: true,
            tags: [CACHE_TAGS.portfolio, CACHE_TAGS.blogs],
          }
        );
      }

      if (!rawText) return null;
      return parseBlogMarkdownFile(rawText, file, username, repoName);
    });

    const posts = resolved
      .filter((p): p is GitHubBlogPost => Boolean(p))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return includeDrafts ? posts : posts.filter((p) => p.published);
  };

  for (const repoName of repoCandidates) {
    try {
      // 1. Check blogs/ or blog/ subfolder first
      for (const subDir of ["blogs", "blog"]) {
        const subContents = await fetchFromOriginPool<GitHubContentItem[]>(
          `blog-dir:${username}:${repoName}:${subDir}`,
          [`https://api.github.com/repos/${username}/${repoName}/contents/${subDir}`],
          async (res) => {
            const parsed = await res.json();
            return Array.isArray(parsed) ? parsed : null;
          },
          {
            bypassCache,
            live: true,
            headers: getHeaders(true),
            tags: [CACHE_TAGS.portfolio, CACHE_TAGS.blogs],
          }
        );

        if (subContents && subContents.length > 0) {
          const mdFiles = subContents.filter(
            (c) => /\.md$/i.test(c.name) && c.name.toLowerCase() !== "readme.md"
          );
          if (mdFiles.length > 0) {
            const posts = await loadMarkdownBatch(mdFiles, repoName);
            if (posts.length > 0 || includeDrafts) return posts;
          }
        }
      }

      // 2. Fallback: check repository root
      const contents = await fetchFromOriginPool<GitHubContentItem[]>(
        `blog-root:${username}:${repoName}`,
        [`https://api.github.com/repos/${username}/${repoName}/contents`],
        async (res) => {
          const parsed = await res.json();
          return Array.isArray(parsed) ? parsed : null;
        },
        {
          bypassCache,
          live: true,
          headers: getHeaders(true),
          tags: [CACHE_TAGS.portfolio, CACHE_TAGS.blogs],
        }
      );

      if (contents && contents.length > 0) {
        const jsonFile = contents.find(
          (c) =>
            c.name.toLowerCase() === "posts.json" || c.name.toLowerCase() === "articles.json"
        );
        if (jsonFile && jsonFile.download_url) {
          const data = await fetchFromOriginPool<GitHubBlogPost[]>(
            `blog-json:${username}:${repoName}:${jsonFile.path}`,
            [...getGitHubFileMirrors(username, repoName, jsonFile.path), jsonFile.download_url],
            async (res) => {
              const parsed = await res.json();
              return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
            },
            {
              bypassCache,
              live: true,
              tags: [CACHE_TAGS.portfolio, CACHE_TAGS.blogs],
            }
          );
          if (data) return includeDrafts ? data : data.filter((p) => p.published);
        }

        const mdFiles = contents.filter(
          (c) => /\.md$/i.test(c.name) && c.name.toLowerCase() !== "readme.md"
        );
        if (mdFiles.length > 0) {
          const posts = await loadMarkdownBatch(mdFiles, repoName);
          if (posts.length > 0 || includeDrafts) return posts;
        }
      }
    } catch (error) {
      console.warn(`Error querying blog repository ${repoName}:`, error);
    }
  }

  return [];
}

export async function fetchGitHubBlogPost(
  slug: string,
  customUsername?: string,
  bypassCache: boolean = false,
  includeDrafts: boolean = false
): Promise<GitHubBlogPost | undefined> {
  const username = customUsername || process.env.GITHUB_USERNAME || "ZAndrie";
  const contentRepo = getContentRepoName();
  const cleanSlug = slug.trim().replace(/[^a-zA-Z0-9._-]/g, "");

  // Fast direct single-file lookup (avoids listing and fetching every article in the repository)
  if (cleanSlug) {
    const filePath = `blogs/${cleanSlug}.md`;
    try {
      if (bypassCache) {
        const apiRes = await fetch(
          `https://api.github.com/repos/${username}/${contentRepo}/contents/${encodeURIComponent(
            "blogs"
          )}/${encodeURIComponent(`${cleanSlug}.md`)}`,
          { headers: getHeaders(true), cache: "no-store", signal: AbortSignal.timeout(5000) }
        );
        if (apiRes.ok) {
          const payload = await apiRes.json();
          if (payload?.content) {
            const rawText = Buffer.from(payload.content, "base64").toString("utf-8");
            const fileMeta: GitHubContentItem = {
              name: `${cleanSlug}.md`,
              path: filePath,
              sha: String(payload.sha || cleanSlug),
              size: Number(payload.size || rawText.length),
              url: String(payload.url || ""),
              html_url: String(
                payload.html_url ||
                  `https://github.com/${username}/${contentRepo}/blob/main/${filePath}`
              ),
              git_url: String(payload.git_url || ""),
              download_url: payload.download_url || null,
              type: "file",
            };
            const post = parseBlogMarkdownFile(rawText, fileMeta, username, contentRepo);
            if (includeDrafts || post.published) return post;
            return undefined;
          }
        }
      } else {
        const rawText = await fetchFromOriginPool<string>(
          `blog-single:${username}:${contentRepo}:${cleanSlug}`,
          getGitHubFileMirrors(username, contentRepo, filePath),
          async (res) => {
            const text = await res.text();
            return text ? text : null;
          },
          {
            bypassCache: false,
            live: true,
            tags: [CACHE_TAGS.portfolio, CACHE_TAGS.blogs],
            timeoutMs: 4500,
          }
        );

        if (rawText) {
          const fileMeta: GitHubContentItem = {
            name: `${cleanSlug}.md`,
            path: filePath,
            sha: cleanSlug,
            size: rawText.length,
            url: "",
            html_url: `https://github.com/${username}/${contentRepo}/blob/main/${filePath}`,
            git_url: "",
            download_url: `https://raw.githubusercontent.com/${username}/${contentRepo}/main/${filePath}`,
            type: "file",
          };
          const post = parseBlogMarkdownFile(rawText, fileMeta, username, contentRepo);
          if (includeDrafts || post.published) return post;
          return undefined;
        }
      }
    } catch {
      // Fall back to full directory scan below
    }
  }

  const posts = await fetchGitHubBlogPosts(customUsername, bypassCache, includeDrafts);
  return posts.find(
    (p) => p.slug.toLowerCase() === slug.toLowerCase() && (includeDrafts || p.published)
  );
}

// Q1 React/GSAP Mini-Projects (Required for Portfolio v1 Foundation)
export function getQ1Projects(): GitHubProject[] {
  return [
    {
      id: "q1-proj-1",
      title: "GSAP Interactive Showcase",
      category: "React / GSAP",
      subtitle:
        "A modern React web portfolio featuring custom GSAP timeline entrance animations, hover transforms, and dynamic particle effects.",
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
      subtitle:
        "Interactive modern web showcase utilizing GSAP ScrollTrigger for pinned animations, scrub effects, and smooth card transitions.",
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
      subtitle:
        "Dynamic card and dashboard interface with orchestrated GSAP stagger animations, responsive grid layouts, and interactive state.",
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
// 4. EXPERTISE (Load-Balanced CDN Mirrors + API Fallback)
// ==========================================
export async function fetchGitHubExpertise(
  customUsername?: string,
  bypassCache: boolean = false
): Promise<GitHubExpertiseItem[]> {
  const username = customUsername || process.env.GITHUB_USERNAME || "ZAndrie";
  const contentRepo = getContentRepoName();
  const repoCandidates = Array.from(new Set([contentRepo, "portfolio-contents"]));
  const cacheOption = bypassCache
    ? { cache: "no-store" as const }
    : { next: { revalidate: DEFAULT_REVALIDATE_SECONDS, tags: [CACHE_TAGS.portfolio, CACHE_TAGS.expertise] } };

  if (!bypassCache) {
    const mirrorData = await fetchFromOriginPool<GitHubExpertiseItem[]>(
      `expertise-json:${username}:${contentRepo}`,
      [
        ...getGitHubFileMirrors(username, contentRepo, "expertise/expertise.json"),
        ...(contentRepo !== "portfolio-contents"
          ? getGitHubFileMirrors(username, "portfolio-contents", "expertise/expertise.json")
          : []),
      ],
      async (res) => {
        const data = await res.json();
        return Array.isArray(data) && data.length > 0 ? data : null;
      },
      {
        bypassCache: false,
        live: true,
        tags: [CACHE_TAGS.portfolio, CACHE_TAGS.expertise],
      }
    );
    if (mirrorData) return mirrorData;
  }

  for (const repoName of repoCandidates) {
    try {
      if (bypassCache) {
        for (const jPath of ["expertise/expertise.json", "expertise.json"]) {
          try {
            const directRes = await fetch(
              `https://api.github.com/repos/${username}/${repoName}/contents/${jPath}`,
              { headers: getHeaders(true), cache: "no-store", signal: AbortSignal.timeout(6500) }
            );
            if (directRes.ok) {
              const jsonData = await directRes.json();
              if (jsonData?.content) {
                const decoded = JSON.parse(Buffer.from(jsonData.content, "base64").toString("utf-8"));
                if (Array.isArray(decoded)) return decoded;
              }
            }
          } catch {
            // continue
          }
        }
      }
      try {
        const subRes = await fetch(
          `https://api.github.com/repos/${username}/${repoName}/contents/expertise`,
          { headers: getHeaders(), ...cacheOption, signal: AbortSignal.timeout(6500) }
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

      const response = await fetch(
        `https://api.github.com/repos/${username}/${repoName}/contents`,
        { headers: getHeaders(), ...cacheOption, signal: AbortSignal.timeout(6500) }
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
// 5. AFFILIATES & POSITIONS (Load-Balanced CDN Mirrors + API Fallback)
// ==========================================
export async function fetchGitHubAffiliates(
  customUsername?: string,
  bypassCache: boolean = false,
  useFallback: boolean = true
): Promise<GitHubAffiliateItem[]> {
  const username = customUsername || process.env.GITHUB_USERNAME || "ZAndrie";
  const contentRepo = getContentRepoName();
  const repoCandidates = Array.from(new Set([contentRepo, "portfolio-contents"]));
  const cacheOption = bypassCache
    ? { cache: "no-store" as const }
    : { next: { revalidate: DEFAULT_REVALIDATE_SECONDS, tags: [CACHE_TAGS.portfolio, CACHE_TAGS.affiliates] } };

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

  if (!bypassCache) {
    const mirrorData = await fetchFromOriginPool<GitHubAffiliateItem[]>(
      `affiliates-json:${username}:${contentRepo}`,
      [
        ...getGitHubFileMirrors(username, contentRepo, "affiliates/affiliates.json"),
        ...(contentRepo !== "portfolio-contents"
          ? getGitHubFileMirrors(username, "portfolio-contents", "affiliates/affiliates.json")
          : []),
      ],
      async (res) => {
        const data = await res.json();
        if (!Array.isArray(data)) return null;
        const normalized = normalizeItems(data);
        return normalized.length > 0 || !useFallback ? normalized : null;
      },
      {
        bypassCache: false,
        live: true,
        tags: [CACHE_TAGS.portfolio, CACHE_TAGS.affiliates],
      }
    );
    if (mirrorData) return mirrorData;
  }

  for (const repoName of repoCandidates) {
    try {
      if (bypassCache) {
        for (const jPath of ["affiliates/affiliates.json", "affiliates.json"]) {
          try {
            const directRes = await fetch(
              `https://api.github.com/repos/${username}/${repoName}/contents/${jPath}`,
              { headers: getHeaders(true), cache: "no-store", signal: AbortSignal.timeout(6500) }
            );
            if (directRes.ok) {
              const jsonData = await directRes.json();
              if (jsonData?.content) {
                const decoded = JSON.parse(Buffer.from(jsonData.content, "base64").toString("utf-8"));
                if (Array.isArray(decoded)) {
                  const normalized = normalizeItems(decoded);
                  if (normalized.length > 0 || !useFallback) return normalized;
                }
              }
            }
          } catch {
            // continue
          }
        }
      }
      try {
        const subRes = await fetch(
          `https://api.github.com/repos/${username}/${repoName}/contents/affiliates`,
          { headers: getHeaders(), ...cacheOption, signal: AbortSignal.timeout(6500) }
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
        { headers: getHeaders(), ...cacheOption, signal: AbortSignal.timeout(6500) }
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

// ==========================================
// 6. MESSAGES / INBOX LOG (Admin-only GitHub-backed CRUD)
// ==========================================
export async function fetchGitHubMessages(
  customUsername?: string,
  bypassCache: boolean = true
): Promise<GitHubMessageItem[]> {
  const username = customUsername || process.env.GITHUB_USERNAME || "ZAndrie";
  const contentRepo = getContentRepoName();

  try {
    const res = await fetch(
      `https://api.github.com/repos/${username}/${contentRepo}/contents/messages/messages.json`,
      {
        headers: getHeaders(true),
        cache: "no-store",
        signal: AbortSignal.timeout(6500),
      }
    );

    if (!res.ok) return [];
    const data = await res.json();
    if (!data?.content) return [];

    const decoded = Buffer.from(data.content, "base64").toString("utf-8");
    const parsed = JSON.parse(decoded);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === "object"))
      .map((m, idx) => {
        const statusRaw = String(m.status || "unread").toLowerCase();
        const status: GitHubMessageItem["status"] =
          statusRaw === "read" || statusRaw === "replied" || statusRaw === "archived"
            ? statusRaw
            : "unread";
        return {
          id: String(m.id || `msg-${idx + 1}`),
          name: String(m.name || "Anonymous"),
          email: String(m.email || ""),
          message: String(m.message || ""),
          status,
          notes: m.notes ? String(m.notes) : "",
          createdAt: m.createdAt ? String(m.createdAt) : new Date().toISOString(),
          updatedAt: m.updatedAt ? String(m.updatedAt) : undefined,
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch {
    return [];
  }
}

// ==========================================
// 7. GITHUB CONTRIBUTIONS DOT-MATRIX GRAPH
// ==========================================
export interface GitHubContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface GitHubContributionData {
  username: string;
  total: number;
  days: GitHubContributionDay[];
}

export async function fetchGitHubContributions(
  customUsername?: string
): Promise<GitHubContributionData> {
  const username = customUsername || process.env.GITHUB_USERNAME || "ZAndrie";

  try {
    const data = await fetchFromOriginPool<{
      total?: { lastYear?: number };
      contributions?: Array<{ date?: string; count?: number; level?: number }>;
    }>(
      `github-contributions:${username}`,
      [`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=last`],
      async (res) => {
        const json = await res.json();
        return json && Array.isArray(json.contributions) ? json : null;
      },
      {
        revalidate: 3600,
        tags: [CACHE_TAGS.portfolio],
        timeoutMs: 5000,
      }
    );

    if (data && Array.isArray(data.contributions) && data.contributions.length > 0) {
      const days: GitHubContributionDay[] = data.contributions.map((d) => {
        const lvl = Math.max(0, Math.min(4, Number(d.level ?? 0))) as 0 | 1 | 2 | 3 | 4;
        return {
          date: String(d.date || ""),
          count: Math.max(0, Number(d.count ?? 0)),
          level: lvl,
        };
      });
      const total =
        typeof data.total?.lastYear === "number"
          ? data.total.lastYear
          : days.reduce((acc, d) => acc + d.count, 0);

      return { username, total, days };
    }
  } catch {
    // Graceful empty fallback below
  }

  return { username, total: 0, days: [] };
}
