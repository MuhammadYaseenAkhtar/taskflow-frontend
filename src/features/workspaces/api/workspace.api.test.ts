import { describe, it, expect, vi, beforeEach } from "vitest";
import { api } from "@/lib/axios";
import { createWorkspace } from "./workspace.api";

vi.mock("@/lib/axios", () => ({
  api: {
    post: vi.fn(),
  },
}));

describe("createWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls POST /workspaces with the workspace name", async () => {
    const mockWorkspace = {
      id: "ws-1",
      name: "My Project",
      role: "OWNER" as const,
      createdAt: "2025-01-01T00:00:00Z",
    };

    vi.mocked(api.post).mockResolvedValueOnce({
      data: { success: true, message: "Created", data: mockWorkspace },
    });

    const result = await createWorkspace("My Project");
    expect(api.post).toHaveBeenCalledWith("/workspaces", {
      name: "My Project",
    });
    expect(result).toEqual(mockWorkspace);
  });

  it("throws on network error", async () => {
    const error = new Error("Network error");
    vi.mocked(api.post).mockRejectedValueOnce(error);

    await expect(createWorkspace("My Project")).rejects.toThrow(
      "Network error",
    );
  });

  it("throws on API error", async () => {
    const error = new Error("Workspace creation failed");
    vi.mocked(api.post).mockRejectedValueOnce(error);

    await expect(createWorkspace("Test Workspace")).rejects.toThrow(
      "Workspace creation failed",
    );
  });
});
