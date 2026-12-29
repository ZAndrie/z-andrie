import type { GitHubProject } from "@/lib/github";

export type ProjectStatusFilter = "all" | "visible" | "hidden";
export type ProjectViewMode = "table" | "grid";

export interface ProjectListQueryState {
  status: ProjectStatusFilter;
  view: ProjectViewMode;
  page: number;
  q: string;
}

export const PROJECTS_FILTER_STORAGE_KEY = "zandrie_admin_projects_filter_v1";

function firstValue(v: string | string[] | undefined): string {
  if (Array.isArray(v)) return v[0] ?? "";
  return typeof v === "string" ? v : "";
}

export function parseProjectListParams(
  raw: Record<string, string | string[] | undefined> | undefined
): ProjectListQueryState & { hasExplicitParams: boolean } {
  const statusRaw = firstValue(raw?.status).toLowerCase();
  const viewRaw = firstValue(raw?.view).toLowerCase();
  const pageRaw = firstValue(raw?.page);
  const qRaw = firstValue(raw?.q);

  const status: ProjectStatusFilter =
    statusRaw === "visible" || statusRaw === "hidden" || statusRaw === "all"
      ? statusRaw
      : "all";

  const view: ProjectViewMode = viewRaw === "grid" ? "grid" : "table";

  const parsedPage = Number.parseInt(pageRaw, 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const q = qRaw.trim();

  const hasExplicitParams = Boolean(
    statusRaw || viewRaw || pageRaw || qRaw
  );

  return { status, view, page, q, hasExplicitParams };
}

export function buildProjectListQuery(state: Partial<ProjectListQueryState>): string {
  const params = new URLSearchParams();
  if (state.status && state.status !== "all") {
    params.set("status", state.status);
  }
  if (state.view && state.view !== "table") {
    params.set("view", state.view);
  }
  if (state.page && state.page > 1) {
    params.set("page", String(state.page));
  }
  const trimmedQ = (state.q ?? "").trim();
  if (trimmedQ) {
    params.set("q", trimmedQ);
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : "";
}

/**
 * Arranges projects so all Visible projects come first and all Hidden projects
 * sit cleanly at the back, preserving each project's display order inside its group.
 */
export function sortAdminProjects(projects: GitHubProject[]): GitHubProject[] {
  return projects
    .map((project, index) => ({ project, index }))
    .sort((a, b) => {
      const aHidden = a.project.hidden ? 1 : 0;
      const bHidden = b.project.hidden ? 1 : 0;
      if (aHidden !== bHidden) return aHidden - bHidden;

      const aOrder = a.project.order ?? Number.MAX_SAFE_INTEGER;
      const bOrder = b.project.order ?? Number.MAX_SAFE_INTEGER;
      if (aOrder !== bOrder) return aOrder - bOrder;

      return a.index - b.index;
    })
    .map((entry) => entry.project);
}
