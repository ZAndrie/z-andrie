import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { fetchGitHubBlogPosts, getContentRepoName } from "@/lib/github";
import { CACHE_TAGS, invalidateOriginCache } from "@/lib/originPool";
import { getAdminSession } from "@/lib/adminAuth";
import {
  ALLOWED_IMAGE_EXTS,
  sanitizeBlogHtml,
  sanitizeYamlString,
  validateUploadFile,
} from "@/lib/sanitize";
import { toSafeImageUrl } from "@/lib/urlSafety";

export const dynamic = "force-dynamic";

function getGitHubHeaders(token: string) {
  return {
    Accept: "application/vnd.github.v3+json",
    Authorization: `Bearer ${token}`,
    "User-Agent": "ZAndrie-Portfolio-Admin",
    "Content-Type": "application/json",
    "Cache-Control": "no-cache",
    Pragma: "no-cache",
  };
}

function slugifyTitle(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function isSafeRepoFilePath(p: string): boolean {
  if (!p || p.includes("..") || p.startsWith("/") || p.includes("\\")) return false;
  return /^(blogs\/|blog\/)?[a-zA-Z0-9._-]+\.md$/i.test(p);
}

function encodeGitHubPath(filePath: string): string {
  return filePath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function revalidateBlogCaches(slugs: string[] = []) {
  invalidateOriginCache("blog");
  revalidateTag(CACHE_TAGS.blogs, { expire: 0 });
  revalidateTag(CACHE_TAGS.portfolio, { expire: 0 });
  revalidatePath("/admin/blog");
  revalidatePath("/admin");
  revalidatePath("/blog");
  revalidatePath("/", "layout");
  for (const s of slugs) {
    if (s) {
      revalidatePath(`/blog/${s}`);
      revalidatePath(`/admin/blog/${s}`);
    }
  }
}

async function uploadBlogCoverToGitHub(
  username: string,
  repoName: string,
  token: string,
  slug: string,
  fileName: string,
  fileBase64: string
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const validated = validateUploadFile(fileName, fileBase64, ALLOWED_IMAGE_EXTS);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  const cleanFileName = `${slug || "article"}-${Date.now()}.${validated.ext}`;
  const imgPath = `blogs/images/${cleanFileName}`;

  const uploadRes = await fetch(
    `https://api.github.com/repos/${username}/${repoName}/contents/${encodeGitHubPath(imgPath)}`,
    {
      method: "PUT",
      headers: getGitHubHeaders(token),
      body: JSON.stringify({
        message: `Upload article cover image: ${cleanFileName}`,
        content: validated.cleanBase64,
        branch: "main",
      }),
    }
  );

  if (!uploadRes.ok) {
    const errData = await uploadRes.json().catch(() => ({}));
    return {
      ok: false,
      error: errData.message || `Failed to upload cover image (status ${uploadRes.status}).`,
    };
  }

  return {
    ok: true,
    url: `https://raw.githubusercontent.com/${username}/${repoName}/main/${imgPath}`,
  };
}

async function resolveExistingBlogFile(
  username: string,
  repoName: string,
  token: string,
  slug: string,
  explicitFilePath?: string
): Promise<{ filePath: string; sha: string; rawText: string } | null> {
  const candidates: string[] = [];
  if (explicitFilePath && isSafeRepoFilePath(explicitFilePath)) {
    candidates.push(explicitFilePath);
  }
  const cleanSlug = slug.replace(/[^a-zA-Z0-9._-]/g, "");
  if (cleanSlug) {
    for (const pathCandidate of [
      `blogs/${cleanSlug}.md`,
      `blog/${cleanSlug}.md`,
      `${cleanSlug}.md`,
    ]) {
      if (!candidates.includes(pathCandidate)) {
        candidates.push(pathCandidate);
      }
    }
  }

  for (const filePath of candidates) {
    const res = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/${encodeGitHubPath(filePath)}`,
      {
        headers: getGitHubHeaders(token),
        cache: "no-store",
      }
    );
    if (res.ok) {
      const data = await res.json();
      if (data?.sha) {
        const rawText = data.content
          ? Buffer.from(data.content, "base64").toString("utf-8")
          : "";
        return { filePath, sha: data.sha, rawText };
      }
    }
  }

  return null;
}

function buildBlogMarkdown(fields: {
  title: string;
  date: string;
  category: string;
  excerpt: string;
  coverImage: string;
  published: boolean;
  content: string;
}): string {
  const safeTitle = sanitizeYamlString(fields.title, 200);
  const safeDate = sanitizeYamlString(fields.date, 40);
  const safeCategory = sanitizeYamlString(fields.category || "Web Development", 80);
  const safeExcerpt = sanitizeYamlString(fields.excerpt, 600);
  const safeCover = fields.coverImage
    ? sanitizeYamlString(toSafeImageUrl(fields.coverImage) || "", 600)
    : "";
  const safeContent = sanitizeBlogHtml(fields.content);

  return `---
title: "${safeTitle}"
date: "${safeDate}"
category: "${safeCategory}"
excerpt: "${safeExcerpt}"
coverImage: "${safeCover}"
published: ${fields.published ? "true" : "false"}
---

${safeContent}
`;
}

function updatePublishedInRawMarkdown(rawText: string, published: boolean): string {
  const normalized = rawText.replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (match) {
    const frontmatterLines = match[1].split("\n");
    let found = false;
    const updatedLines = frontmatterLines.map((line) => {
      if (/^\s*published\s*:/i.test(line)) {
        found = true;
        return `published: ${published ? "true" : "false"}`;
      }
      return line;
    });
    if (!found) {
      updatedLines.push(`published: ${published ? "true" : "false"}`);
    }
    return `---\n${updatedLines.join("\n")}\n---\n${match[2]}`;
  }

  return `---\npublished: ${published ? "true" : "false"}\n---\n\n${normalized}`;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const posts = await fetchGitHubBlogPosts(undefined, true, true);
  return NextResponse.json(posts);
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const rawTitle = typeof body?.title === "string" ? body.title.trim() : "";
    const rawExcerpt = typeof body?.excerpt === "string" ? body.excerpt.trim() : "";
    const rawCategory =
      typeof body?.category === "string" && body.category.trim()
        ? body.category.trim()
        : "Web Development";
    const rawContent = typeof body?.content === "string" ? body.content : "";
    const rawCoverImage = typeof body?.coverImage === "string" ? body.coverImage.trim() : "";
    const coverFileName = typeof body?.coverFileName === "string" ? body.coverFileName.trim() : "";
    const coverFileBase64 = typeof body?.coverFileBase64 === "string" ? body.coverFileBase64 : "";
    const published = typeof body?.published === "boolean" ? body.published : true;

    if (!rawTitle || rawTitle.length > 200) {
      return NextResponse.json(
        { message: "Please provide a valid title (1–200 characters)." },
        { status: 400 }
      );
    }

    if (!rawContent || rawContent.length > 100_000) {
      return NextResponse.json(
        { message: "Article content is required and must be under 100 KB." },
        { status: 400 }
      );
    }

    const username = process.env.GITHUB_USERNAME || "ZAndrie";
    const token = process.env.GITHUB_TOKEN;
    const contentRepo = getContentRepoName();

    if (!token) {
      return NextResponse.json({ message: "GITHUB_TOKEN is not configured" }, { status: 400 });
    }

    let slug = slugifyTitle(rawTitle);
    if (!slug) {
      return NextResponse.json(
        { message: "Title must include at least one letter or number." },
        { status: 400 }
      );
    }

    // Avoid colliding with an existing article slug
    const existing = await resolveExistingBlogFile(username, contentRepo, token, slug);
    if (existing) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    let finalCoverImage = rawCoverImage ? toSafeImageUrl(rawCoverImage) || "" : "";
    if (coverFileName && coverFileBase64) {
      const uploaded = await uploadBlogCoverToGitHub(
        username,
        contentRepo,
        token,
        slug,
        coverFileName,
        coverFileBase64
      );
      if (!uploaded.ok) {
        return NextResponse.json({ message: uploaded.error }, { status: 400 });
      }
      finalCoverImage = uploaded.url;
    }

    const markdownContent = buildBlogMarkdown({
      title: rawTitle,
      date: new Date().toISOString().split("T")[0],
      category: rawCategory,
      excerpt: rawExcerpt,
      coverImage: finalCoverImage,
      published,
      content: rawContent,
    });

    const filePath = `blogs/${slug}.md`;
    const res = await fetch(
      `https://api.github.com/repos/${username}/${contentRepo}/contents/${encodeGitHubPath(filePath)}`,
      {
        method: "PUT",
        headers: getGitHubHeaders(token),
        body: JSON.stringify({
          message: `Add article: ${sanitizeYamlString(rawTitle, 120)}`,
          content: Buffer.from(markdownContent).toString("base64"),
          branch: "main",
        }),
      }
    );

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return NextResponse.json(
        { message: errData.message || "Could not save article to the content repository." },
        { status: 502 }
      );
    }

    revalidateBlogCaches([slug]);
    return NextResponse.json(
      { success: true, slug, coverImage: finalCoverImage, published },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Error publishing blog post:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const originalSlug = typeof body?.originalSlug === "string" ? body.originalSlug.trim() : "";
    const explicitFilePath = typeof body?.filePath === "string" ? body.filePath.trim() : "";
    const rawTitle = typeof body?.title === "string" ? body.title.trim() : "";
    const rawExcerpt = typeof body?.excerpt === "string" ? body.excerpt.trim() : "";
    const rawCategory =
      typeof body?.category === "string" && body.category.trim()
        ? body.category.trim()
        : "Web Development";
    const rawContent = typeof body?.content === "string" ? body.content : "";
    const rawDate =
      typeof body?.date === "string" && body.date.trim()
        ? body.date.trim().split("T")[0]
        : new Date().toISOString().split("T")[0];
    const rawCoverImage = typeof body?.coverImage === "string" ? body.coverImage.trim() : "";
    const coverFileName = typeof body?.coverFileName === "string" ? body.coverFileName.trim() : "";
    const coverFileBase64 = typeof body?.coverFileBase64 === "string" ? body.coverFileBase64 : "";
    const published = typeof body?.published === "boolean" ? body.published : true;

    const targetSlug = originalSlug || (typeof body?.slug === "string" ? body.slug.trim() : "");
    if (!targetSlug) {
      return NextResponse.json({ message: "Missing article slug." }, { status: 400 });
    }
    if (!rawTitle || rawTitle.length > 200) {
      return NextResponse.json(
        { message: "Please provide a valid title (1–200 characters)." },
        { status: 400 }
      );
    }
    if (!rawContent || rawContent.length > 100_000) {
      return NextResponse.json(
        { message: "Article content is required and must be under 100 KB." },
        { status: 400 }
      );
    }

    const username = process.env.GITHUB_USERNAME || "ZAndrie";
    const token = process.env.GITHUB_TOKEN;
    const contentRepo = getContentRepoName();

    if (!token) {
      return NextResponse.json({ message: "GITHUB_TOKEN is not configured" }, { status: 400 });
    }

    const existing = await resolveExistingBlogFile(
      username,
      contentRepo,
      token,
      targetSlug,
      explicitFilePath
    );

    if (!existing) {
      return NextResponse.json(
        { message: "Article file could not be found in the content repository." },
        { status: 404 }
      );
    }

    let finalCoverImage = rawCoverImage ? toSafeImageUrl(rawCoverImage) || "" : "";
    if (coverFileName && coverFileBase64) {
      const uploaded = await uploadBlogCoverToGitHub(
        username,
        contentRepo,
        token,
        targetSlug,
        coverFileName,
        coverFileBase64
      );
      if (!uploaded.ok) {
        return NextResponse.json({ message: uploaded.error }, { status: 400 });
      }
      finalCoverImage = uploaded.url;
    }

    const markdownContent = buildBlogMarkdown({
      title: rawTitle,
      date: rawDate,
      category: rawCategory,
      excerpt: rawExcerpt,
      coverImage: finalCoverImage,
      published,
      content: rawContent,
    });

    const updateRes = await fetch(
      `https://api.github.com/repos/${username}/${contentRepo}/contents/${encodeGitHubPath(
        existing.filePath
      )}`,
      {
        method: "PUT",
        headers: getGitHubHeaders(token),
        body: JSON.stringify({
          message: `Update article: ${sanitizeYamlString(rawTitle, 120)}`,
          content: Buffer.from(markdownContent).toString("base64"),
          sha: existing.sha,
          branch: "main",
        }),
      }
    );

    if (!updateRes.ok) {
      const errData = await updateRes.json().catch(() => ({}));
      return NextResponse.json(
        { message: errData.message || "Failed to update article on GitHub." },
        { status: 502 }
      );
    }

    revalidateBlogCaches([targetSlug]);
    return NextResponse.json({
      success: true,
      slug: targetSlug,
      coverImage: finalCoverImage,
      published,
    });
  } catch (error: unknown) {
    console.error("Error updating blog post:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const slug = typeof body?.slug === "string" ? body.slug.trim() : "";
    const explicitFilePath = typeof body?.filePath === "string" ? body.filePath.trim() : "";
    const published = typeof body?.published === "boolean" ? body.published : null;

    if (!slug || published === null) {
      return NextResponse.json(
        { message: "Provide slug and published status." },
        { status: 400 }
      );
    }

    const username = process.env.GITHUB_USERNAME || "ZAndrie";
    const token = process.env.GITHUB_TOKEN;
    const contentRepo = getContentRepoName();

    if (!token) {
      return NextResponse.json({ message: "GITHUB_TOKEN is not configured" }, { status: 400 });
    }

    const existing = await resolveExistingBlogFile(
      username,
      contentRepo,
      token,
      slug,
      explicitFilePath
    );
    if (!existing) {
      return NextResponse.json({ message: "Article not found." }, { status: 404 });
    }

    const updatedMarkdown = updatePublishedInRawMarkdown(existing.rawText, published);

    const updateRes = await fetch(
      `https://api.github.com/repos/${username}/${contentRepo}/contents/${encodeGitHubPath(
        existing.filePath
      )}`,
      {
        method: "PUT",
        headers: getGitHubHeaders(token),
        body: JSON.stringify({
          message: `${published ? "Publish" : "Unpublish"} article: ${slug}`,
          content: Buffer.from(updatedMarkdown).toString("base64"),
          sha: existing.sha,
          branch: "main",
        }),
      }
    );

    if (!updateRes.ok) {
      const errData = await updateRes.json().catch(() => ({}));
      return NextResponse.json(
        { message: errData.message || "Failed to update publish status." },
        { status: 502 }
      );
    }

    revalidateBlogCaches([slug]);
    return NextResponse.json({ success: true, slug, published });
  } catch (error: unknown) {
    console.error("Error toggling blog status:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    let slug = url.searchParams.get("slug")?.trim() || "";
    let explicitFilePath = url.searchParams.get("filePath")?.trim() || "";

    if (!slug) {
      const body = await req.json().catch(() => ({}));
      slug = typeof body?.slug === "string" ? body.slug.trim() : "";
      explicitFilePath = typeof body?.filePath === "string" ? body.filePath.trim() : "";
    }

    if (!slug) {
      return NextResponse.json({ message: "Missing article slug." }, { status: 400 });
    }

    const username = process.env.GITHUB_USERNAME || "ZAndrie";
    const token = process.env.GITHUB_TOKEN;
    const contentRepo = getContentRepoName();

    if (!token) {
      return NextResponse.json({ message: "GITHUB_TOKEN is not configured" }, { status: 400 });
    }

    const existing = await resolveExistingBlogFile(
      username,
      contentRepo,
      token,
      slug,
      explicitFilePath
    );
    if (!existing) {
      return NextResponse.json({ message: "Article file not found." }, { status: 404 });
    }

    const deleteRes = await fetch(
      `https://api.github.com/repos/${username}/${contentRepo}/contents/${encodeGitHubPath(
        existing.filePath
      )}`,
      {
        method: "DELETE",
        headers: getGitHubHeaders(token),
        body: JSON.stringify({
          message: `Delete article: ${slug}`,
          sha: existing.sha,
          branch: "main",
        }),
      }
    );

    if (!deleteRes.ok) {
      const errData = await deleteRes.json().catch(() => ({}));
      return NextResponse.json(
        { message: errData.message || "Failed to delete article from GitHub." },
        { status: 502 }
      );
    }

    revalidateBlogCaches([slug]);
    return NextResponse.json({ success: true, slug });
  } catch (error: unknown) {
    console.error("Error deleting blog post:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
