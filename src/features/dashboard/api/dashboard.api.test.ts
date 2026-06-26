import { describe, it, expect, vi, beforeEach } from "vitest";
import { api } from "@/lib/axios";
import { getDashboard } from "./dashboard.api";

vi.mock("@/lib/axios", () => ({
  api: {
    get: vi.fn(),
  },
}));

const MOCK_DASHBOARD_DATA = {
  summary: {
    totalProjects: 5,
    totalMembers: 3,
    overdueTasks: 2,
    taskCounts: { TODO: 8, IN_PROGRESS: 3, DONE: 10, CANCELLED: 1 },
  },
  recentTasks: [
    {
      id: "task-1",
      projectId: "proj-1",
      projectName: "Web App",
      title: "Implement login flow",
      status: "IN_PROGRESS",
      priority: "HIGH",
      assigneeId: "user-1",
      dueDate: "2025-02-15T00:00:00Z",
      createdAt: "2025-01-20T00:00:00Z",
      updatedAt: "2025-01-25T00:00:00Z",
    },
  ],
  pagination: { page: 1, limit: 20, totalItems: 1, totalPages: 1 },
};

describe("getDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls GET /workspaces/{workspaceId}/dashboard", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: MOCK_DASHBOARD_DATA },
    });

    const result = await getDashboard("ws-1");
    expect(api.get).toHaveBeenCalledWith("/workspaces/ws-1/dashboard", {
      params: undefined,
    });
    expect(result).toEqual(MOCK_DASHBOARD_DATA);
  });

  it("passes optional page and limit params", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: MOCK_DASHBOARD_DATA },
    });

    await getDashboard("ws-1", { page: 2, limit: 5 });
    expect(api.get).toHaveBeenCalledWith("/workspaces/ws-1/dashboard", {
      params: { page: 2, limit: 5 },
    });
  });

  it("returns the full dashboard shape (summary, recentTasks, pagination)", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: MOCK_DASHBOARD_DATA },
    });

    const result = await getDashboard("ws-1");
    expect(result.summary.totalProjects).toBe(5);
    expect(result.summary.totalMembers).toBe(3);
    expect(result.summary.overdueTasks).toBe(2);
    expect(result.summary.taskCounts).toEqual({
      TODO: 8,
      IN_PROGRESS: 3,
      DONE: 10,
      CANCELLED: 1,
    });
    expect(result.recentTasks).toHaveLength(1);
    expect(result.recentTasks[0].title).toBe("Implement login flow");
    expect(result.pagination.totalItems).toBe(1);
  });

  it("throws on network error", async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error("Network error"));

    await expect(getDashboard("ws-1")).rejects.toThrow("Network error");
  });

  it("throws on API error", async () => {
    vi.mocked(api.get).mockRejectedValueOnce(
      new Error("Dashboard not available"),
    );

    await expect(getDashboard("ws-1")).rejects.toThrow(
      "Dashboard not available",
    );
  });
});
