import { describe, it, expect, vi, beforeEach } from "vitest";
import { api } from "@/lib/axios";
import {
  getProjectMembers,
  assignProjectMember,
  removeProjectMember,
} from "./projectMembers.api";

vi.mock("@/lib/axios", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

const WORKSPACE_ID = "ws-1";
const PROJECT_ID = "proj-1";

const MOCK_MEMBER = {
  id: "user-1",
  name: "Alice Chen",
  email: "alice@example.com",
  avatarUrl: null,
};

describe("getProjectMembers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls GET /workspaces/{workspaceId}/projects/{projectId}/members and returns the list", async () => {
    const members = [
      { ...MOCK_MEMBER, id: "user-1", name: "Alice Chen" },
      { ...MOCK_MEMBER, id: "user-2", name: "Bob Martinez" },
    ];

    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: members },
    });

    const result = await getProjectMembers(WORKSPACE_ID, PROJECT_ID);
    expect(api.get).toHaveBeenCalledWith(
      "/workspaces/ws-1/projects/proj-1/members",
    );
    expect(result).toEqual(members);
  });

  it("returns an empty array when there are no members", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: [] },
    });

    const result = await getProjectMembers(WORKSPACE_ID, PROJECT_ID);
    expect(result).toEqual([]);
  });

  it("throws on API error", async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error("Failed to fetch"));

    await expect(
      getProjectMembers(WORKSPACE_ID, PROJECT_ID),
    ).rejects.toThrow("Failed to fetch");
  });
});

describe("assignProjectMember", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls POST /workspaces/{workspaceId}/projects/{projectId}/members with userId", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { success: true, message: "Assigned", data: MOCK_MEMBER },
    });

    const result = await assignProjectMember(
      WORKSPACE_ID,
      PROJECT_ID,
      "user-1",
    );

    expect(api.post).toHaveBeenCalledWith(
      "/workspaces/ws-1/projects/proj-1/members",
      { userId: "user-1" },
    );
    expect(result).toEqual(MOCK_MEMBER);
  });

  it("throws on API error", async () => {
    vi.mocked(api.post).mockRejectedValueOnce(new Error("Conflict"));

    await expect(
      assignProjectMember(WORKSPACE_ID, PROJECT_ID, "user-1"),
    ).rejects.toThrow("Conflict");
  });
});

describe("removeProjectMember", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls DELETE /workspaces/{workspaceId}/projects/{projectId}/members/{userId}", async () => {
    vi.mocked(api.delete).mockResolvedValueOnce({});

    await removeProjectMember(WORKSPACE_ID, PROJECT_ID, "user-1");

    expect(api.delete).toHaveBeenCalledWith(
      "/workspaces/ws-1/projects/proj-1/members/user-1",
    );
  });

  it("throws on API error", async () => {
    vi.mocked(api.delete).mockRejectedValueOnce(new Error("Forbidden"));

    await expect(
      removeProjectMember(WORKSPACE_ID, PROJECT_ID, "user-1"),
    ).rejects.toThrow("Forbidden");
  });
});
