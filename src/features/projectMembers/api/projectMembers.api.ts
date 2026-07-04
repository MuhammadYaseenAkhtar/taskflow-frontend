import { api } from "@/lib/axios";
import type { ProjectMemberItem } from "@/features/projectMembers/schemas/projectMembers.schemas";

/** Shape of the list project members API response. */
interface ListProjectMembersApiResponse {
  success: boolean;
  message: string;
  data: ProjectMemberItem[];
}

/** Shape of the assign project member API response. */
interface AssignProjectMemberApiResponse {
  success: boolean;
  message: string;
  data: ProjectMemberItem;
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

/**
 * Assign a workspace member to a project.
 *
 * Calls POST /workspaces/{workspaceId}/projects/{projectId}/members.
 * Requires OWNER role on the workspace.
 * Returns the created project member record.
 */
export async function assignProjectMember(
  workspaceId: string,
  projectId: string,
  userId: string,
): Promise<ProjectMemberItem> {
  const { data } = await api.post<AssignProjectMemberApiResponse>(
    `/workspaces/${workspaceId}/projects/${projectId}/members`,
    { userId },
  );
  return data.data;
}

/**
 * Remove a member from a project.
 *
 * Calls DELETE /workspaces/{workspaceId}/projects/{projectId}/members/{userId}.
 * Requires OWNER role on the workspace.
 */
export async function removeProjectMember(
  workspaceId: string,
  projectId: string,
  userId: string,
): Promise<void> {
  await api.delete(
    `/workspaces/${workspaceId}/projects/${projectId}/members/${userId}`,
  );
}
