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
