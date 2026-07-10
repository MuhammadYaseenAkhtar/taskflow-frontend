import { api } from "@/lib/axios";

/** Shape of the invite object returned by the API. */
export interface InviteItem {
  id: string;
  email: string;
  status: "PENDING" | "ACCEPTED" | "CANCELLED" | "EXPIRED";
  expiresAt: string;
  createdAt: string;
  /** Invite token — only present in the send response, not in listing. */
  token?: string;
  /** Full invite URL — only present in the send response. */
  inviteLink?: string;
}

/** Shape of the send invite API response. */
interface SendInviteApiResponse {
  success: boolean;
  message: string;
  data: InviteItem;
}

/** Shape of the get invites API response. */
interface GetInvitesApiResponse {
  success: boolean;
  message: string;
  data: InviteItem[];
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



/**
 * Fetch all invitations for a workspace.
 *
 * Calls GET /workspaces/{workspaceId}/invites.
 * Returns an array of invite objects.
 */
export async function getInvites(
  workspaceId: string,
): Promise<InviteItem[]> {
  const { data } = await api.get<GetInvitesApiResponse>(
    `/workspaces/${workspaceId}/invites`,
  );
  return data.data;
}

/**
 * Cancel a pending invitation.
 *
 * Calls DELETE /workspaces/{workspaceId}/invites/{inviteId}.
 * Requires OWNER role. Returns 200 on success.
 */
export async function cancelInvite(
  workspaceId: string,
  inviteId: string,
): Promise<void> {
  await api.delete(`/workspaces/${workspaceId}/invites/${inviteId}`);
}

/** Shape of the accept invite API response. */
interface AcceptInviteApiResponse {
  success: boolean;
  message: string;
  data: {
    role: string;
    workspace: {
      id: string;
      name: string;
      ownerId: string;
    };
  };
}

/**
 * Accept a workspace invitation.
 *
 * Calls POST /invites/accept/{token}.
 * Public endpoint — no auth required. The backend validates the
 * email against the invite record.
 */
export async function acceptInvite(
  token: string,
  email: string,
): Promise<{ workspaceId: string }> {
  const { data } = await api.post<AcceptInviteApiResponse>(
    `/invites/accept/${token}`,
    { email },
  );
  return { workspaceId: data.data.workspace.id };
}
