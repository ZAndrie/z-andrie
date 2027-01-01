"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getAdminSession } from "@/lib/adminAuth";
import { getContentRepoName, type GitHubMessageItem } from "@/lib/github";
import { CACHE_TAGS, invalidateOriginCache } from "@/lib/originPool";

const MESSAGES_JSON_PATH = "messages/messages.json";
const ALLOWED_STATUSES = new Set<GitHubMessageItem["status"]>([
  "unread",
  "read",
  "replied",
  "archived",
]);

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

function revalidateMessageCaches() {
  invalidateOriginCache("messages");
  updateTag(CACHE_TAGS.messages);
  revalidatePath("/admin/messages");
  revalidatePath("/admin");
}

async function readMessagesList(
  username: string,
  repoName: string,
  token: string
): Promise<{ sha?: string; list: GitHubMessageItem[] }> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/${MESSAGES_JSON_PATH}`,
      { headers: getGitHubHeaders(token), cache: "no-store" }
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

async function commitMessagesList(
  username: string,
  repoName: string,
  token: string,
  list: GitHubMessageItem[],
  sha: string | undefined,
  commitMessage: string
) {
  const res = await fetch(
    `https://api.github.com/repos/${username}/${repoName}/contents/${MESSAGES_JSON_PATH}`,
    {
      method: "PUT",
      headers: getGitHubHeaders(token),
      body: JSON.stringify({
        message: commitMessage,
        content: Buffer.from(JSON.stringify(list, null, 2)).toString("base64"),
        sha,
        branch: "main",
      }),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Failed to commit ${MESSAGES_JSON_PATH} (status ${res.status})`);
  }
}

export async function createMessageEntry(data: {
  name: string;
  email: string;
  message: string;
  status?: GitHubMessageItem["status"];
  notes?: string;
}) {
  if (!(await getAdminSession())) {
    return { success: false, error: "Unauthorized. Please sign in to the Admin panel." };
  }

  const username = process.env.GITHUB_USERNAME || "ZAndrie";
  const repoName = getContentRepoName();
  const token = process.env.GITHUB_TOKEN;

  if (!token) {
    return { success: false, error: "GITHUB_TOKEN is missing in your environment variables." };
  }

  const name = (data.name || "").trim().slice(0, 120);
  const email = (data.email || "").trim().slice(0, 254);
  const message = (data.message || "").trim().slice(0, 4000);
  const notes = (data.notes || "").trim().slice(0, 2000);
  const status: GitHubMessageItem["status"] =
    data.status && ALLOWED_STATUSES.has(data.status) ? data.status : "unread";

  if (!name || !email || !message) {
    return { success: false, error: "Name, email, and message are required." };
  }

  try {
    const { sha, list } = await readMessagesList(username, repoName, token);
    const now = new Date().toISOString();
    const entry: GitHubMessageItem = {
      id: `msg-${Date.now()}`,
      name,
      email,
      message,
      status,
      notes,
      createdAt: now,
      updatedAt: now,
    };

    const nextList = [entry, ...list].slice(0, 500);
    await commitMessagesList(
      username,
      repoName,
      token,
      nextList,
      sha,
      `Log message inquiry from ${name}`
    );

    revalidateMessageCaches();
    return { success: true, item: entry };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to save message.";
    console.error("Error creating message entry:", error);
    return { success: false, error: msg };
  }
}

export async function updateMessageEntry(
  id: string,
  data: {
    name?: string;
    email?: string;
    message?: string;
    status?: GitHubMessageItem["status"];
    notes?: string;
  }
) {
  if (!(await getAdminSession())) {
    return { success: false, error: "Unauthorized. Please sign in to the Admin panel." };
  }

  const username = process.env.GITHUB_USERNAME || "ZAndrie";
  const repoName = getContentRepoName();
  const token = process.env.GITHUB_TOKEN;

  if (!token) {
    return { success: false, error: "GITHUB_TOKEN is missing in your environment variables." };
  }

  try {
    const { sha, list } = await readMessagesList(username, repoName, token);
    if (!sha) {
      return { success: false, error: "Messages archive could not be found." };
    }

    const idx = list.findIndex((item) => item.id === id);
    if (idx === -1) {
      return { success: false, error: "Message entry not found." };
    }

    const current = list[idx];
    const nextStatus: GitHubMessageItem["status"] =
      data.status && ALLOWED_STATUSES.has(data.status) ? data.status : current.status;

    const updated: GitHubMessageItem = {
      ...current,
      name: data.name !== undefined ? data.name.trim().slice(0, 120) : current.name,
      email: data.email !== undefined ? data.email.trim().slice(0, 254) : current.email,
      message: data.message !== undefined ? data.message.trim().slice(0, 4000) : current.message,
      notes: data.notes !== undefined ? data.notes.trim().slice(0, 2000) : current.notes || "",
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };

    list[idx] = updated;
    await commitMessagesList(
      username,
      repoName,
      token,
      list,
      sha,
      `Update message ${id} (${nextStatus})`
    );

    revalidateMessageCaches();
    return { success: true, item: updated };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to update message.";
    console.error("Error updating message entry:", error);
    return { success: false, error: msg };
  }
}

export async function deleteMessageEntry(id: string) {
  if (!(await getAdminSession())) {
    return { success: false, error: "Unauthorized. Please sign in to the Admin panel." };
  }

  const username = process.env.GITHUB_USERNAME || "ZAndrie";
  const repoName = getContentRepoName();
  const token = process.env.GITHUB_TOKEN;

  if (!token) {
    return { success: false, error: "GITHUB_TOKEN is missing in your environment variables." };
  }

  try {
    const { sha, list } = await readMessagesList(username, repoName, token);
    if (!sha) {
      return { success: false, error: "Messages archive could not be found." };
    }

    const updatedList = list.filter((item) => item.id !== id);
    await commitMessagesList(
      username,
      repoName,
      token,
      updatedList,
      sha,
      `Delete message ${id}`
    );

    revalidateMessageCaches();
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to delete message.";
    console.error("Error deleting message entry:", error);
    return { success: false, error: msg };
  }
}
