import { api } from "@/lib/axios";

/** Workspace object returned by the API. */
export interface WorkspaceItem {
  id: string;
  name: string;
  role: "OWNER" | "MEMBER";
  createdAt: string;
}

/** Shape of the create workspace API response. */
interface CreateWorkspaceApiResponse {
  success: boolean;
  message: string;
  data: WorkspaceItem;
}

/** Shape of the list workspaces API response. */
interface ListWorkspacesApiResponse {
  success: boolean;
  message: string;
  data: WorkspaceItem[];
}

/** Shape of a single workspace API response. */
interface WorkspaceApiResponse {
  success: boolean;
  message: string;
  data: WorkspaceItem;
}

/**
 * Create a new workspace.
 *
 * Calls POST /workspaces.
 * Returns the created workspace with the caller's role (always OWNER).
 */
export async function createWorkspace(
  name: string,
): Promise<WorkspaceItem> {
  const { data } = await api.post<CreateWorkspaceApiResponse>(
    "/workspaces",
    { name },
  );
  return data.data;
}

/**
 * List all accessible workspaces.
 *
 * Calls GET /workspaces.
 * Returns an array of workspaces with the caller's role in each.
 */
export async function listWorkspaces(): Promise<WorkspaceItem[]> {
  const { data } = await api.get<ListWorkspacesApiResponse>("/workspaces");
  return data.data;
}

/**
 * Get a single workspace by ID.
 *
 * Calls GET /workspaces/{id}.
 */
export async function getWorkspace(id: string): Promise<WorkspaceItem> {
  const { data } = await api.get<WorkspaceApiResponse>(
    `/workspaces/${id}`,
  );
  return data.data;
}

/**
 * Update a workspace name.
 *
 * Calls PATCH /workspaces/{id}.
 * Requires OWNER role on the backend.
 */
export async function updateWorkspace(
  id: string,
  name: string,
): Promise<WorkspaceItem> {
  const { data } = await api.patch<WorkspaceApiResponse>(
    `/workspaces/${id}`,
    { name },
  );
  return data.data;
}

/**
 * Delete a workspace.
 *
 * Calls DELETE /workspaces/{id}.
 * Requires OWNER role on the backend.
 * Irreversible — permanently removes all projects, tasks, and data.
 */
export async function deleteWorkspace(id: string): Promise<void> {
  await api.delete(`/workspaces/${id}`);
}
