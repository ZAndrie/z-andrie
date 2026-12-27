import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { fetchGitHubBlogPosts, getContentRepoName } from "@/lib/github";
import { getAdminSession } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { title, excerpt, content, coverImage } = body;

    const username = process.env.GITHUB_USERNAME || "ZAndrie";
    const token = process.env.GITHUB_TOKEN;
    const contentRepo = getContentRepoName();
    const repoCandidates = [contentRepo, "Blogs-Repository", "blogs-repository", "blog", "Blog", "blogs", "articles"];

    if (!token) {
      return NextResponse.json({ message: "GITHUB_TOKEN is not configured" }, { status: 400 });
    }

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    const markdownContent = `---
title: "${title.replace(/"/g, '\\"')}"
date: "${new Date().toISOString().split("T")[0]}"
category: "Web Development"
excerpt: "${(excerpt || "").replace(/"/g, '\\"')}"
coverImage: "${coverImage || ""}"
---

${content}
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
              message: `Add post: ${title}`,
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

    revalidatePath("/admin/blog");
    revalidatePath("/blog");
    return NextResponse.json({ success: true, slug }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Internal Server Error" }, { status: 500 });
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
