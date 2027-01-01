"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getAdminSession } from "@/lib/adminAuth";
import { getContentRepoName, type GitHubAffiliateItem } from "@/lib/github";
import { CACHE_TAGS, invalidateOriginCache } from "@/lib/originPool";

function revalidateAffiliateCaches() {
  invalidateOriginCache("affiliates");
  updateTag(CACHE_TAGS.affiliates);
  updateTag(CACHE_TAGS.portfolio);
  revalidatePath("/admin/affiliates");
  revalidatePath("/admin");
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

async function ensureAdminSession() {
  return Boolean(await getAdminSession());
}

async function resolveAffiliatesJsonPath(username: string, repoName: string): Promise<string> {
  try {
    const checkSub = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/affiliates/affiliates.json`,
      { headers: getGitHubHeaders(), cache: "no-store" }
    );
    if (checkSub.ok) return "affiliates/affiliates.json";

    const checkRoot = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/affiliates.json`,
      { headers: getGitHubHeaders(), cache: "no-store" }
    );
    if (checkRoot.ok) return "affiliates.json";
  } catch {
    // fallback to folder convention matching blogs/, certificates/, expertise/, projects/
  }
  return "affiliates/affiliates.json";
}

async function readAffiliatesList(
  username: string,
  repoName: string,
  jsonPath: string
): Promise<{ sha?: string; list: GitHubAffiliateItem[] }> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/${jsonPath}`,
      { headers: getGitHubHeaders(), cache: "no-store" }
    );
    if (res.ok) {
      const jsonData = await res.json();
      const sha = jsonData.sha as string | undefined;
      if (jsonData.content) {
        const decoded = Buffer.from(jsonData.content, "base64").toString("utf-8");
        const parsed = JSON.parse(decoded);
        return { sha, list: Array.isArray(parsed) ? parsed : [] };
      }
      return { sha, list: [] };
    }
  } catch {
    // file does not exist yet — will be created on first PUT
  }
  return { sha: undefined, list: [] };
}

export async function createAffiliateItem(data: {
  organization: string;
  position: string;
  period: string;
  location?: string;
  description?: string;
  url?: string;
  status?: string;
}) {
  if (!(await ensureAdminSession())) {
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
    const jsonPath = await resolveAffiliatesJsonPath(username, repoName);
    const { sha, list } = await readAffiliatesList(username, repoName, jsonPath);

    const newItem: GitHubAffiliateItem = {
      id: `aff-${Date.now()}`,
      organization: data.organization.trim(),
      position: data.position.trim(),
      period: data.period.trim(),
      location: data.location?.trim() || "",
      description: data.description?.trim() || "",
      url: data.url?.trim() || "",
      status: data.status?.trim() || "Active",
      order: list.length + 1,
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
          message: `Add affiliate: ${newItem.position} at ${newItem.organization}`,
          content: Buffer.from(JSON.stringify(list, null, 2)).toString("base64"),
          sha,
          branch: "main",
        }),
      }
    );

    if (!updateRes.ok) {
      const errData = await updateRes.json();
      throw new Error(
        errData.message || `Failed to commit to GitHub (status: ${updateRes.status})`
      );
    }

    revalidateAffiliateCaches();

    return { success: true, item: newItem };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to commit affiliate to GitHub";
    console.error("Error creating affiliate item on GitHub:", error);
    return { success: false, error: message };
  }
}

export async function updateAffiliateItem(
  id: string,
  data: {
    organization: string;
    position: string;
    period: string;
    location?: string;
    description?: string;
    url?: string;
    status?: string;
  }
) {
  if (!(await ensureAdminSession())) {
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
    const jsonPath = await resolveAffiliatesJsonPath(username, repoName);
    const { sha, list } = await readAffiliatesList(username, repoName, jsonPath);

    if (!sha) {
      throw new Error(`Could not find ${jsonPath} on GitHub`);
    }

    const index = list.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new Error("Affiliate entry not found");
    }

    list[index] = {
      ...list[index],
      organization: data.organization.trim(),
      position: data.position.trim(),
      period: data.period.trim(),
      location: data.location?.trim() || "",
      description: data.description?.trim() || "",
      url: data.url?.trim() || "",
      status: data.status?.trim() || "Active",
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
          message: `Update affiliate: ${list[index].position} at ${list[index].organization}`,
          content: Buffer.from(JSON.stringify(list, null, 2)).toString("base64"),
          sha,
          branch: "main",
        }),
      }
    );

    if (!updateRes.ok) {
      const errData = await updateRes.json();
      throw new Error(errData.message || "Failed to update affiliates.json on GitHub");
    }

    revalidateAffiliateCaches();

    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update affiliate on GitHub";
    console.error("Error updating affiliate item on GitHub:", error);
    return { success: false, error: message };
  }
}

export async function deleteAffiliateItem(id: string) {
  if (!(await ensureAdminSession())) {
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
    const jsonPath = await resolveAffiliatesJsonPath(username, repoName);
    const { sha, list } = await readAffiliatesList(username, repoName, jsonPath);

    if (!sha) {
      throw new Error(`Could not find ${jsonPath} on GitHub`);
    }

    const updatedList = list.filter((item) => item.id !== id);

    const updateRes = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/${jsonPath}`,
      {
        method: "PUT",
        headers: {
          ...getGitHubHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: `Delete affiliate item ${id}`,
          content: Buffer.from(JSON.stringify(updatedList, null, 2)).toString("base64"),
          sha,
          branch: "main",
        }),
      }
    );

    if (!updateRes.ok) {
      const errData = await updateRes.json();
      throw new Error(errData.message || "Failed to update affiliates.json on GitHub");
    }

    revalidateAffiliateCaches();

    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete affiliate from GitHub";
    console.error("Error deleting affiliate item from GitHub:", error);
    return { success: false, error: message };
  }
}
