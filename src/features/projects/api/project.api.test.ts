import { describe, it, expect, vi, beforeEach } from "vitest";
import { api } from "@/lib/axios";
import { createProject, deleteProject, getProjects, updateProject } from "./project.api";

vi.mock("@/lib/axios", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

const WORKSPACE_ID = "ws-1";

const MOCK_PROJECT = {
  id: "proj-1",
  name: "Web App",
  description: "Main web application",
  workspaceId: WORKSPACE_ID,
  createdById: "user-1",
  createdAt: "2025-06-01T00:00:00Z",
  updatedAt: "2025-06-01T00:00:00Z",
};

describe("getProjects", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls GET /workspaces/{workspaceId}/projects and returns the list", async () => {
    const projects = [
      { ...MOCK_PROJECT, id: "proj-1", name: "Web App" },
      { ...MOCK_PROJECT, id: "proj-2", name: "Mobile App" },
    ];

    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: projects },
    });

    const result = await getProjects(WORKSPACE_ID);
    expect(api.get).toHaveBeenCalledWith("/workspaces/ws-1/projects");
    expect(result).toEqual(projects);
  });

  it("returns an empty array when there are no projects", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: [] },
    });

    const result = await getProjects(WORKSPACE_ID);
    expect(result).toEqual([]);
  });

  it("throws on API error", async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error("Failed to fetch"));

    await expect(getProjects(WORKSPACE_ID)).rejects.toThrow("Failed to fetch");
  });
});

describe("createProject", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls POST /workspaces/{workspaceId}/projects with name only", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { success: true, message: "Created", data: MOCK_PROJECT },
    });

    const result = await createProject(WORKSPACE_ID, { name: "Web App" });

    expect(api.post).toHaveBeenCalledWith("/workspaces/ws-1/projects", {
      name: "Web App",
    });
    expect(result).toEqual(MOCK_PROJECT);
  });

  it("calls POST with name and description when provided", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { success: true, message: "Created", data: MOCK_PROJECT },
    });

    const result = await createProject(WORKSPACE_ID, {
      name: "Web App",
      description: "Main web application",
    });

    expect(api.post).toHaveBeenCalledWith("/workspaces/ws-1/projects", {
      name: "Web App",
      description: "Main web application",
    });
    expect(result).toEqual(MOCK_PROJECT);
  });

  it("throws on API error", async () => {
    vi.mocked(api.post).mockRejectedValueOnce(new Error("Forbidden"));

    await expect(
      createProject(WORKSPACE_ID, { name: "Web App" }),
    ).rejects.toThrow("Forbidden");
  });
});

describe("updateProject", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls PATCH /workspaces/{workspaceId}/projects/{projectId} with name only", async () => {
    vi.mocked(api.patch).mockResolvedValueOnce({
      data: { success: true, message: "Updated", data: MOCK_PROJECT },
    });

    const result = await updateProject(WORKSPACE_ID, "proj-1", {
      name: "Renamed",
    });

    expect(api.patch).toHaveBeenCalledWith(
      "/workspaces/ws-1/projects/proj-1",
      { name: "Renamed" },
    );
    expect(result).toEqual(MOCK_PROJECT);
  });

  it("calls PATCH with name and description when provided", async () => {
    vi.mocked(api.patch).mockResolvedValueOnce({
      data: { success: true, message: "Updated", data: MOCK_PROJECT },
    });

    const result = await updateProject(WORKSPACE_ID, "proj-1", {
      name: "Renamed",
      description: "Updated description",
    });

    expect(api.patch).toHaveBeenCalledWith(
      "/workspaces/ws-1/projects/proj-1",
      { name: "Renamed", description: "Updated description" },
    );
    expect(result).toEqual(MOCK_PROJECT);
  });

  it("throws on API error", async () => {
    vi.mocked(api.patch).mockRejectedValueOnce(new Error("Forbidden"));

    await expect(
      updateProject(WORKSPACE_ID, "proj-1", { name: "Renamed" }),
    ).rejects.toThrow("Forbidden");
  });
});

describe("deleteProject", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls DELETE /workspaces/{workspaceId}/projects/{projectId}", async () => {
    vi.mocked(api.delete).mockResolvedValueOnce({});

    await deleteProject(WORKSPACE_ID, "proj-1");

    expect(api.delete).toHaveBeenCalledWith(
      "/workspaces/ws-1/projects/proj-1",
    );
  });

  it("throws on API error", async () => {
    vi.mocked(api.delete).mockRejectedValueOnce(new Error("Forbidden"));

    await expect(
      deleteProject(WORKSPACE_ID, "proj-1"),
    ).rejects.toThrow("Forbidden");
  });
});
