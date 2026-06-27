import { api } from "@/lib/axios";

/** Shape of the invite object returned by the API. */
export interface InviteItem {
  id: string;
  email: string;
  token: string;
  status: "PENDING" | "ACCEPTED" | "CANCELLED" | "EXPIRED";
  expiresAt: string;
}

/** Shape of the send invite API response. */
interface SendInviteApiResponse {
  success: boolean;
  message: string;
  data: InviteItem;
}

/**
 * Send an invitation to join a workspace.
 *
 * Calls POST /workspaces/{workspaceId}/invites.
 * Requires OWNER role. Returns 201 on success.
 */
export async function sendInvite(
  workspaceId: string,
  email: string,
): Promise<InviteItem> {
  const { data } = await api.post<SendInviteApiResponse>(
    `/workspaces/${workspaceId}/invites`,
    { email },
  );
  return data.data;
}
