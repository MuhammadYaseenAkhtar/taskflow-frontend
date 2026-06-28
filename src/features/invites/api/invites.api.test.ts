import { describe, it, expect, vi, beforeEach } from "vitest";
import { api } from "@/lib/axios";
import {
  sendInvite,
  getInvites,
  cancelInvite,
  acceptInvite,
} from "./invites.api";

vi.mock("@/lib/axios", () => ({
  api: {
    post: vi.fn(),
    get: vi.fn(),
    delete: vi.fn(),
  },
}));

const WORKSPACE_ID = "ws-1";

const MOCK_INVITE = {
  id: "inv-1",
  email: "test@example.com",
  status: "PENDING" as const,
  expiresAt: "2025-01-02T00:00:00Z",
  createdAt: "2025-01-01T00:00:00Z",
  token: "abc123",
};

describe("sendInvite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls POST /workspaces/{workspaceId}/invites with the email", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { success: true, message: "Sent", data: MOCK_INVITE },
    });

    const result = await sendInvite(WORKSPACE_ID, "test@example.com");

    expect(api.post).toHaveBeenCalledWith("/workspaces/ws-1/invites", {
      email: "test@example.com",
    });
    expect(result).toEqual(MOCK_INVITE);
  });

  it("throws on network error", async () => {
    vi.mocked(api.post).mockRejectedValueOnce(new Error("Network error"));

    await expect(
      sendInvite(WORKSPACE_ID, "test@example.com"),
    ).rejects.toThrow("Network error");
  });

  it("throws on API error", async () => {
    vi.mocked(api.post).mockRejectedValueOnce(
      new Error("Failed to send invitation"),
    );

    await expect(
      sendInvite(WORKSPACE_ID, "test@example.com"),
    ).rejects.toThrow("Failed to send invitation");
  });
});

describe("getInvites", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls GET /workspaces/{workspaceId}/invites and returns the list", async () => {
    const invites = [
      { ...MOCK_INVITE, id: "inv-1", email: "alice@example.com" },
      { ...MOCK_INVITE, id: "inv-2", email: "bob@example.com" },
    ];

    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: invites },
    });

    const result = await getInvites(WORKSPACE_ID);
    expect(api.get).toHaveBeenCalledWith("/workspaces/ws-1/invites");
    expect(result).toEqual(invites);
  });

  it("returns an empty array when there are no invites", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: [] },
    });

    const result = await getInvites(WORKSPACE_ID);
    expect(result).toEqual([]);
  });

  it("throws on API error", async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error("Failed to fetch"));

    await expect(getInvites(WORKSPACE_ID)).rejects.toThrow("Failed to fetch");
  });
});

describe("cancelInvite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls DELETE /workspaces/{workspaceId}/invites/{inviteId}", async () => {
    vi.mocked(api.delete).mockResolvedValueOnce({});

    await cancelInvite(WORKSPACE_ID, "inv-1");

    expect(api.delete).toHaveBeenCalledWith(
      "/workspaces/ws-1/invites/inv-1",
    );
  });

  it("throws on API error", async () => {
    vi.mocked(api.delete).mockRejectedValueOnce(new Error("Forbidden"));

    await expect(
      cancelInvite(WORKSPACE_ID, "inv-1"),
    ).rejects.toThrow("Forbidden");
  });
});

describe("acceptInvite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls POST /invites/accept/{token} with the email", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        success: true,
        message: "Accepted",
        data: {
          role: "MEMBER",
          workspace: { id: "ws-1", name: "My Workspace", ownerId: "user-1" },
        },
      },
    });

    const result = await acceptInvite("valid-token", "test@example.com");

    expect(api.post).toHaveBeenCalledWith(
      "/invites/accept/valid-token",
      { email: "test@example.com" },
    );
    expect(result).toEqual({ workspaceId: "ws-1" });
  });

  it("throws on API error", async () => {
    vi.mocked(api.post).mockRejectedValueOnce(new Error("Not found"));

    await expect(
      acceptInvite("bad-token", "test@example.com"),
    ).rejects.toThrow("Not found");
  });
});
