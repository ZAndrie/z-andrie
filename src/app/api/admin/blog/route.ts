import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { fetchGitHubBlogPosts, getContentRepoName } from "@/lib/github";
import { getAdminSession } from "@/lib/adminAuth";
import { sanitizeBlogHtml, sanitizeYamlString } from "@/lib/sanitize";
import { toSafeExternalUrl } from "@/lib/urlSafety";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const rawTitle = typeof body?.title === "string" ? body.title.trim() : "";
    const rawExcerpt = typeof body?.excerpt === "string" ? body.excerpt.trim() : "";
    const rawContent = typeof body?.content === "string" ? body.content : "";
    const rawCoverImage = typeof body?.coverImage === "string" ? body.coverImage.trim() : "";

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
    const repoCandidates = [contentRepo, "Blogs-Repository", "blogs-repository", "blog", "Blog", "blogs", "articles"];

    if (!token) {
      return NextResponse.json({ message: "GITHUB_TOKEN is not configured" }, { status: 400 });
    }

    const slug = rawTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80);

    if (!slug) {
      return NextResponse.json(
        { message: "Title must include at least one letter or number." },
        { status: 400 }
      );
    }

    const safeTitle = sanitizeYamlString(rawTitle, 200);
    const safeExcerpt = sanitizeYamlString(rawExcerpt, 400);
    const safeCover = rawCoverImage ? toSafeExternalUrl(rawCoverImage) || "" : "";
    const safeContent = sanitizeBlogHtml(rawContent);

    const markdownContent = `---
title: "${safeTitle}"
date: "${new Date().toISOString().split("T")[0]}"
category: "Web Development"
excerpt: "${safeExcerpt}"
coverImage: "${sanitizeYamlString(safeCover, 500)}"
---

${safeContent}
`;

    for (const repoName of repoCandidates) {
      try {
        // Preferred subfolder is blogs/
        const filePath = repoName === contentRepo ? `blogs/${slug}.md` : `${slug}.md`;
        const res = await fetch(
          `https://api.github.com/repos/${username}/${repoName}/contents/${filePath}`,
          {
            method: "PUT",
            headers: {
              Accept: "application/vnd.github.v3+json",
              Authorization: `Bearer ${token}`,
              "User-Agent": "ZAndrie-Portfolio-Admin",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              message: `Add post: ${safeTitle}`,
              content: Buffer.from(markdownContent).toString("base64"),
              branch: "main",
            }),
          }
        );

        if (res.ok) {
          revalidatePath("/admin/blog");
          revalidatePath("/blog");
          return NextResponse.json({ success: true, slug }, { status: 201 });
        }
      } catch (e) {
        console.warn(`Error writing to ${repoName}:`, e);
      }
    }

    return NextResponse.json(
      { message: "Could not save article to the content repository." },
      { status: 502 }
    );
  } catch (error: unknown) {
    console.error("Error publishing blog post:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const posts = await fetchGitHubBlogPosts();
  return NextResponse.json(posts);
}
