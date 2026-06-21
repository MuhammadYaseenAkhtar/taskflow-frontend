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
