import { api } from "@/lib/axios";
import type { ProjectMemberItem } from "@/features/projectMembers/schemas/projectMembers.schemas";

/** Shape of the list project members API response. */
interface ListProjectMembersApiResponse {
  success: boolean;
  message: string;
  data: ProjectMemberItem[];
}

/**
 * Fetch all members assigned to a project.
 *
 * Calls GET /workspaces/{workspaceId}/projects/{projectId}/members.
 */
export async function getProjectMembers(
  workspaceId: string,
  projectId: string,
): Promise<ProjectMemberItem[]> {
  const { data } = await api.get<ListProjectMembersApiResponse>(
    `/workspaces/${workspaceId}/projects/${projectId}/members`,
  );
  return data.data;
}
