import { api } from "@/lib/axios";

/** Project object returned by the API. */
export interface ProjectItem {
  id: string;
  name: string;
  description: string | null;
  workspaceId: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

/** Shape of the create project API response. */
interface CreateProjectApiResponse {
  success: boolean;
  message: string;
  data: ProjectItem;
}

/** Shape of the list projects API response. */
interface ListProjectsApiResponse {
  success: boolean;
  message: string;
  data: ProjectItem[];
}

/**
 * Create a new project in a workspace.
 *
 * Calls POST /workspaces/{workspaceId}/projects.
 * Requires OWNER role on the backend.
 */
export async function createProject(
  workspaceId: string,
  payload: { name: string; description?: string },
): Promise<ProjectItem> {
  const { data } = await api.post<CreateProjectApiResponse>(
    `/workspaces/${workspaceId}/projects`,
    payload,
  );
  return data.data;
}

/**
 * List all projects in a workspace.
 *
 * Calls GET /workspaces/{workspaceId}/projects.
 */
export async function getProjects(
  workspaceId: string,
): Promise<ProjectItem[]> {
  const { data } = await api.get<ListProjectsApiResponse>(
    `/workspaces/${workspaceId}/projects`,
  );
  return data.data;
}

/**
 * Get a single project by ID.
 *
 * Calls GET /workspaces/{workspaceId}/projects/{projectId}.
 */
export async function getProject(
  workspaceId: string,
  projectId: string,
): Promise<ProjectItem> {
  const { data } = await api.get<CreateProjectApiResponse>(
    `/workspaces/${workspaceId}/projects/${projectId}`,
  );
  return data.data;
}

/**
 * Update a project's name and/or description.
 *
 * Calls PATCH /workspaces/{workspaceId}/projects/{projectId}.
 * Requires OWNER role on the backend.
 */
export async function updateProject(
  workspaceId: string,
  projectId: string,
  payload: { name: string; description?: string },
): Promise<ProjectItem> {
  const { data } = await api.patch<CreateProjectApiResponse>(
    `/workspaces/${workspaceId}/projects/${projectId}`,
    payload,
  );
  return data.data;
}

/**
 * Delete a project from a workspace.
 *
 * Calls DELETE /workspaces/{workspaceId}/projects/{projectId}.
 * Requires OWNER role on the backend.
 */
export async function deleteProject(
  workspaceId: string,
  projectId: string,
): Promise<void> {
  await api.delete(`/workspaces/${workspaceId}/projects/${projectId}`);
}
