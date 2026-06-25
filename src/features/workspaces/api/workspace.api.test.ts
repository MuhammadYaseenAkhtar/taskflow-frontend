import { describe, it, expect, vi, beforeEach } from "vitest";
import { api } from "@/lib/axios";
import {
  createWorkspace,
  listWorkspaces,
  getWorkspace,
  updateWorkspace,
  deleteWorkspace,
} from "./workspace.api";

vi.mock("@/lib/axios", () => ({
  api: {
    post: vi.fn(),
    get: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

const MOCK_WORKSPACE = {
  id: "ws-1",
  name: "My Project",
  role: "OWNER" as const,
  createdAt: "2025-01-01T00:00:00Z",
};

describe("createWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls POST /workspaces with the workspace name", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { success: true, message: "Created", data: MOCK_WORKSPACE },
    });

    const result = await createWorkspace("My Project");
    expect(api.post).toHaveBeenCalledWith("/workspaces", {
      name: "My Project",
    });
    expect(result).toEqual(MOCK_WORKSPACE);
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

describe("listWorkspaces", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls GET /workspaces and returns the workspace list", async () => {
    const workspaces = [
      { ...MOCK_WORKSPACE, id: "ws-1", name: "Alpha" },
      { ...MOCK_WORKSPACE, id: "ws-2", name: "Beta", role: "MEMBER" as const },
    ];

    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: workspaces },
    });

    const result = await listWorkspaces();
    expect(api.get).toHaveBeenCalledWith("/workspaces");
    expect(result).toEqual(workspaces);
  });

  it("returns an empty array when there are no workspaces", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: [] },
    });

    const result = await listWorkspaces();
    expect(result).toEqual([]);
  });

  it("throws on API error", async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error("Failed to fetch"));

    await expect(listWorkspaces()).rejects.toThrow("Failed to fetch");
  });
});

describe("getWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls GET /workspaces/{id} and returns the workspace", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: MOCK_WORKSPACE },
    });

    const result = await getWorkspace("ws-1");
    expect(api.get).toHaveBeenCalledWith("/workspaces/ws-1");
    expect(result).toEqual(MOCK_WORKSPACE);
  });

  it("throws on API error", async () => {
    vi.mocked(api.get).mockRejectedValueOnce(
      new Error("Workspace not found"),
    );

    await expect(getWorkspace("invalid-id")).rejects.toThrow(
      "Workspace not found",
    );
  });
});

describe("updateWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls PATCH /workspaces/{id} with the new name", async () => {
    const updated = { ...MOCK_WORKSPACE, name: "Renamed" };
    vi.mocked(api.patch).mockResolvedValueOnce({
      data: { success: true, message: "Updated", data: updated },
    });

    const result = await updateWorkspace("ws-1", "Renamed");
    expect(api.patch).toHaveBeenCalledWith("/workspaces/ws-1", {
      name: "Renamed",
    });
    expect(result).toEqual(updated);
  });

  it("throws on API error", async () => {
    vi.mocked(api.patch).mockRejectedValueOnce(
      new Error("Unauthorized"),
    );

    await expect(updateWorkspace("ws-1", "Renamed")).rejects.toThrow(
      "Unauthorized",
    );
  });
});

describe("deleteWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls DELETE /workspaces/{id}", async () => {
    vi.mocked(api.delete).mockResolvedValueOnce({});

    await deleteWorkspace("ws-1");
    expect(api.delete).toHaveBeenCalledWith("/workspaces/ws-1");
  });

  it("throws on API error", async () => {
    vi.mocked(api.delete).mockRejectedValueOnce(
      new Error("Forbidden"),
    );

    await expect(deleteWorkspace("ws-1")).rejects.toThrow("Forbidden");
  });
});
