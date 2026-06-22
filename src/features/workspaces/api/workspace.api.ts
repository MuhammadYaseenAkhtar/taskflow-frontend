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
