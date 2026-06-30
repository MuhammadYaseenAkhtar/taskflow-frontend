import { describe, it, expect, vi, beforeEach } from "vitest";
import { api } from "@/lib/axios";
import { getMembers, removeMember } from "./members.api";

vi.mock("@/lib/axios", () => ({
  api: {
    get: vi.fn(),
    delete: vi.fn(),
  },
}));

const WORKSPACE_ID = "ws-1";

const MOCK_MEMBER = {
  id: "user-1",
  name: "Alice Chen",
  email: "alice@example.com",
  avatarUrl: null,
  role: "MEMBER" as const,
};

describe("getMembers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls GET /workspaces/{workspaceId}/members and returns the list", async () => {
    const members = [
      { ...MOCK_MEMBER, id: "user-1", name: "Alice Chen" },
      { ...MOCK_MEMBER, id: "user-2", name: "Bob Martinez", role: "OWNER" as const },
    ];

    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: members },
    });

    const result = await getMembers(WORKSPACE_ID);
    expect(api.get).toHaveBeenCalledWith("/workspaces/ws-1/members");
    expect(result).toEqual(members);
  });

  it("returns an empty array when there are no members", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: [] },
    });

    const result = await getMembers(WORKSPACE_ID);
    expect(result).toEqual([]);
  });

  it("throws on API error", async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error("Failed to fetch"));

    await expect(getMembers(WORKSPACE_ID)).rejects.toThrow("Failed to fetch");
  });
});

describe("removeMember", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls DELETE /workspaces/{workspaceId}/members/{userId}", async () => {
    vi.mocked(api.delete).mockResolvedValueOnce({});

    await removeMember(WORKSPACE_ID, "user-1");

    expect(api.delete).toHaveBeenCalledWith(
      "/workspaces/ws-1/members/user-1",
    );
  });

  it("throws on API error", async () => {
    vi.mocked(api.delete).mockRejectedValueOnce(new Error("Forbidden"));

    await expect(
      removeMember(WORKSPACE_ID, "user-1"),
    ).rejects.toThrow("Forbidden");
  });
});
