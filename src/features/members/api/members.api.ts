import { api } from "@/lib/axios";
import type { MemberItem } from "@/features/members/schemas/members.schemas";

/** Shape of the get members API response. */
interface GetMembersApiResponse {
  success: boolean;
  message: string;
  data: MemberItem[];
}

/**
 * Fetch all members of a workspace.
 *
 * Calls GET /workspaces/{workspaceId}/members.
 * Returns an array of member objects with their roles.
 */
export async function getMembers(
  workspaceId: string,
): Promise<MemberItem[]> {
  const { data } = await api.get<GetMembersApiResponse>(
    `/workspaces/${workspaceId}/members`,
  );
  return data.data;
}

/**
 * Remove a member from a workspace.
 *
 * Calls DELETE /workspaces/{workspaceId}/members/{userId}.
 * Requires OWNER role. Cannot remove the workspace owner.
 */
export async function removeMember(
  workspaceId: string,
  userId: string,
): Promise<void> {
  await api.delete(`/workspaces/${workspaceId}/members/${userId}`);
}
