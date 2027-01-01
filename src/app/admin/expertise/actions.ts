"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getAdminSession } from "@/lib/adminAuth";
import { getContentRepoName } from "@/lib/github";
import { CACHE_TAGS, invalidateOriginCache } from "@/lib/originPool";

function revalidateExpertiseCaches() {
  invalidateOriginCache("expertise");
  updateTag(CACHE_TAGS.expertise);
  updateTag(CACHE_TAGS.portfolio);
  revalidatePath("/admin/expertise");
  revalidatePath("/admin");
  revalidatePath("/expertise");
  revalidatePath("/resume");
  revalidatePath("/", "layout");
}

function getGitHubHeaders() {
  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "ZAndrie-Portfolio-Admin",
    "Cache-Control": "no-cache",
    Pragma: "no-cache",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function resolveExpertiseJsonPath(username: string, repoName: string): Promise<string> {
  try {
    const checkSub = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/expertise/expertise.json`,
      { headers: getGitHubHeaders(), cache: "no-store" }
    );
    if (checkSub.ok) return "expertise/expertise.json";

    const checkRoot = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/expertise.json`,
      { headers: getGitHubHeaders(), cache: "no-store" }
    );
    if (checkRoot.ok) return "expertise.json";
  } catch {
    // fallback
  }
  return "expertise/expertise.json";
}

export async function createExpertiseItem(data: {
  category: string;
  title: string;
  subtitle?: string;
  year?: string;
  percentage?: string;
  order?: number;
  desc?: string;
  bullets?: string[];
  achievements?: string[];
}) {
  if (!(await getAdminSession())) {
    return { success: false, error: "Unauthorized. Please sign in to the Admin panel." };
  }

  const username = process.env.GITHUB_USERNAME || "ZAndrie";
  const repoName = getContentRepoName();
  const token = process.env.GITHUB_TOKEN;

  if (!token) {
    return {
      success: false,
      error: "GITHUB_TOKEN is missing in your environment variables.",
    };
  }

  try {
    const jsonPath = await resolveExpertiseJsonPath(username, repoName);
    let expertiseJsonSha: string | undefined = undefined;
    let list: any[] = [];

    try {
      const res = await fetch(
        `https://api.github.com/repos/${username}/${repoName}/contents/${jsonPath}`,
        { headers: getGitHubHeaders(), cache: "no-store" }
      );
      if (res.ok) {
        const jsonData = await res.json();
        expertiseJsonSha = jsonData.sha;
        if (jsonData.content) {
          const decoded = Buffer.from(jsonData.content, "base64").toString("utf-8");
          list = JSON.parse(decoded);
          if (!Array.isArray(list)) list = [];
        }
      }
    } catch {
      list = [];
    }

    const rawBullets =
      data.achievements && data.achievements.length > 0
        ? data.achievements
        : data.bullets && data.bullets.length > 0
        ? data.bullets
        : data.desc
        ? data.desc.split("\n").map((l) => l.trim()).filter(Boolean)
        : [];

    const newItem = {
      id: `exp-${Date.now()}`,
      category: data.category,
      title: data.title,
      subtitle: data.subtitle || "",
      year: data.year || "",
      percentage: data.percentage || "100%",
      order: list.length + 1,
      desc: data.desc || rawBullets.join("\n"),
      bullets: rawBullets,
      achievements: rawBullets,
    };

    list.push(newItem);

    const updateRes = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/${jsonPath}`,
      {
        method: "PUT",
        headers: {
          ...getGitHubHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: `Add expertise item: ${data.title}`,
          content: Buffer.from(JSON.stringify(list, null, 2)).toString("base64"),
          sha: expertiseJsonSha,
          branch: "main",
        }),
      }
    );

    if (!updateRes.ok) {
      const errData = await updateRes.json();
      throw new Error(errData.message || `Failed to commit to GitHub (status: ${updateRes.status})`);
    }

    revalidateExpertiseCaches();

    return { success: true, item: newItem };
  } catch (error: any) {
    console.error("Error creating expertise item on GitHub:", error);
    return { success: false, error: error.message || "Failed to commit item to GitHub" };
  }
}

export async function deleteExpertiseItem(id: string) {
  if (!(await getAdminSession())) {
    return { success: false, error: "Unauthorized. Please sign in to the Admin panel." };
  }

  const username = process.env.GITHUB_USERNAME || "ZAndrie";
  const repoName = getContentRepoName();
  const token = process.env.GITHUB_TOKEN;

  if (!token) {
    return {
      success: false,
      error: "GITHUB_TOKEN is missing in your environment variables.",
    };
  }

  try {
    const jsonPath = await resolveExpertiseJsonPath(username, repoName);
    const res = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/${jsonPath}`,
      { headers: getGitHubHeaders(), cache: "no-store" }
    );

    if (!res.ok) {
      throw new Error(`Could not find ${jsonPath} on GitHub`);
    }

    const jsonData = await res.json();
    const expertiseJsonSha = jsonData.sha;
    let list: any[] = [];
    if (jsonData.content) {
      const decoded = Buffer.from(jsonData.content, "base64").toString("utf-8");
      list = JSON.parse(decoded);
    }

    const updatedList = list.filter((item: any) => item.id !== id);

    const updateRes = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/${jsonPath}`,
      {
        method: "PUT",
        headers: {
          ...getGitHubHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: `Delete expertise item ${id}`,
          content: Buffer.from(JSON.stringify(updatedList, null, 2)).toString("base64"),
          sha: expertiseJsonSha,
          branch: "main",
        }),
      }
    );

    if (!updateRes.ok) {
      const errData = await updateRes.json();
      throw new Error(errData.message || "Failed to update expertise.json on GitHub");
    }

    revalidateExpertiseCaches();

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting expertise item from GitHub:", error);
    return { success: false, error: error.message };
  }
}

export async function updateExpertiseItem(id: string, data: {
  category: string;
  title: string;
  subtitle?: string;
  year: string;
  percentage?: string;
  order?: number;
  desc?: string;
  bullets?: string[];
  achievements?: string[];
}) {
  if (!(await getAdminSession())) {
    return { success: false, error: "Unauthorized. Please sign in to the Admin panel." };
  }

  const username = process.env.GITHUB_USERNAME || "ZAndrie";
  const repoName = getContentRepoName();
  const token = process.env.GITHUB_TOKEN;

  if (!token) {
    return {
      success: false,
      error: "GITHUB_TOKEN is missing in your environment variables.",
    };
  }

  try {
    const jsonPath = await resolveExpertiseJsonPath(username, repoName);
    const res = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/${jsonPath}`,
      { headers: getGitHubHeaders(), cache: "no-store" }
    );

    if (!res.ok) {
      throw new Error(`Could not find ${jsonPath} on GitHub`);
    }

    const jsonData = await res.json();
    const expertiseJsonSha = jsonData.sha;
    let list: any[] = [];
    if (jsonData.content) {
      const decoded = Buffer.from(jsonData.content, "base64").toString("utf-8");
      list = JSON.parse(decoded);
    }

    const index = list.findIndex((item: any) => item.id === id);
    if (index === -1) {
      throw new Error("Item not found");
    }

    const rawBullets =
      data.achievements !== undefined
        ? data.achievements
        : data.bullets !== undefined
        ? data.bullets
        : data.desc !== undefined
        ? data.desc.split("\n").map((l) => l.trim()).filter(Boolean)
        : list[index].achievements || list[index].bullets || [];

    list[index] = {
      ...list[index],
      category: data.category,
      title: data.title,
      subtitle: data.subtitle || "",
      year: data.year,
      percentage: data.percentage || "100%",
      desc: data.desc !== undefined ? data.desc : list[index].desc || rawBullets.join("\n"),
      bullets: rawBullets,
      achievements: rawBullets,
    };

    const updateRes = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/${jsonPath}`,
      {
        method: "PUT",
        headers: {
          ...getGitHubHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: `Update expertise item: ${data.title}`,
          content: Buffer.from(JSON.stringify(list, null, 2)).toString("base64"),
          sha: expertiseJsonSha,
          branch: "main",
        }),
      }
    );

    if (!updateRes.ok) {
      const errData = await updateRes.json();
      throw new Error(errData.message || "Failed to update expertise.json on GitHub");
    }

    revalidateExpertiseCaches();

    return { success: true };
  } catch (error: any) {
    console.error("Error updating expertise item on GitHub:", error);
    return { success: false, error: error.message };
  }
}
