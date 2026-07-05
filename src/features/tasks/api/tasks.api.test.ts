import { describe, it, expect, vi, beforeEach } from "vitest";
import { api } from "@/lib/axios";
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
} from "./tasks.api";

vi.mock("@/lib/axios", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

const WORKSPACE_ID = "ws-1";
const PROJECT_ID = "proj-1";
const TASK_ID = "task-1";

const MOCK_TASK = {
  id: TASK_ID,
  projectId: PROJECT_ID,
  createdById: "user-1",
  assigneeId: null,
  assignedById: null,
  title: "Test task",
  description: null,
  status: "TODO" as const,
  priority: "MEDIUM" as const,
  dueDate: null,
  completedAt: null,
  cancelledAt: null,
  createdAt: "2025-01-15T10:00:00.000Z",
  updatedAt: "2025-01-15T10:00:00.000Z",
};

/** Wrap a task array as the GET /tasks response envelope. */
function enveloped(
  tasks: typeof MOCK_TASK[],
  meta: { page: number; limit: number; totalItems: number; totalPages: number },
) {
  return {
    data: { success: true, message: "OK", data: tasks, meta },
  };
}

describe("getTasks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls GET /workspaces/{workspaceId}/projects/{projectId}/tasks and returns the paginated result", async () => {
    const tasks = [
      { ...MOCK_TASK, id: "task-1", title: "Task one" },
      { ...MOCK_TASK, id: "task-2", title: "Task two" },
    ];

    vi.mocked(api.get).mockResolvedValueOnce(
      enveloped(tasks, { page: 1, limit: 20, totalItems: 2, totalPages: 1 }),
    );

    const result = await getTasks(WORKSPACE_ID, PROJECT_ID);

    expect(api.get).toHaveBeenCalledWith(
      "/workspaces/ws-1/projects/proj-1/tasks",
      { params: undefined },
    );
    expect(result.items).toEqual(tasks);
    expect(result.meta).toEqual({ page: 1, limit: 20, totalItems: 2, totalPages: 1 });
  });

  it("passes filter params when provided", async () => {
    vi.mocked(api.get).mockResolvedValueOnce(
      enveloped([MOCK_TASK], { page: 1, limit: 20, totalItems: 1, totalPages: 1 }),
    );

    await getTasks(WORKSPACE_ID, PROJECT_ID, {
      status: "TODO",
      assigneeId: "user-1",
    });

    expect(api.get).toHaveBeenCalledWith(
      "/workspaces/ws-1/projects/proj-1/tasks",
      { params: { status: "TODO", assigneeId: "user-1" } },
    );
  });

  it("passes page and limit params when provided", async () => {
    vi.mocked(api.get).mockResolvedValueOnce(
      enveloped([MOCK_TASK], { page: 3, limit: 10, totalItems: 25, totalPages: 3 }),
    );

    const result = await getTasks(WORKSPACE_ID, PROJECT_ID, { page: 3, limit: 10 });

    expect(api.get).toHaveBeenCalledWith(
      "/workspaces/ws-1/projects/proj-1/tasks",
      { params: { page: 3, limit: 10 } },
    );
    expect(result.meta.page).toBe(3);
    expect(result.meta.limit).toBe(10);
  });

  it("returns an empty items array with sensible meta when there are no tasks", async () => {
    vi.mocked(api.get).mockResolvedValueOnce(
      enveloped([], { page: 1, limit: 20, totalItems: 0, totalPages: 1 }),
    );

    const result = await getTasks(WORKSPACE_ID, PROJECT_ID);
    expect(result.items).toEqual([]);
    expect(result.meta.totalItems).toBe(0);
  });

  it("falls back to a sensible meta when the backend omits it", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "OK", data: [MOCK_TASK] },
    });

    const result = await getTasks(WORKSPACE_ID, PROJECT_ID, { page: 2, limit: 5 });
    expect(result.items).toHaveLength(1);
    expect(result.meta).toEqual({
      page: 2,
      limit: 5,
      totalItems: 1,
      totalPages: 1,
    });
  });

  it("throws on API error", async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error("Failed to fetch"));

    await expect(getTasks(WORKSPACE_ID, PROJECT_ID)).rejects.toThrow(
      "Failed to fetch",
    );
  });
});

describe("createTask", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls POST /workspaces/{workspaceId}/projects/{projectId}/tasks with the payload", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { success: true, message: "Created", data: MOCK_TASK },
    });

    const payload = {
      title: "New task",
      priority: "HIGH" as const,
    };

    const result = await createTask(WORKSPACE_ID, PROJECT_ID, payload);

    expect(api.post).toHaveBeenCalledWith(
      "/workspaces/ws-1/projects/proj-1/tasks",
      payload,
    );
    expect(result).toEqual(MOCK_TASK);
  });

  it("throws on API error", async () => {
    vi.mocked(api.post).mockRejectedValueOnce(new Error("Validation failed"));

    await expect(
      createTask(WORKSPACE_ID, PROJECT_ID, { title: "Task" }),
    ).rejects.toThrow("Validation failed");
  });
});

describe("updateTask", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls PATCH /workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId} with partial payload", async () => {
    vi.mocked(api.patch).mockResolvedValueOnce({
      data: {
        success: true,
        message: "Updated",
        data: { ...MOCK_TASK, title: "Updated title" },
      },
    });

    const payload = { title: "Updated title" };

    const result = await updateTask(WORKSPACE_ID, PROJECT_ID, TASK_ID, payload);

    expect(api.patch).toHaveBeenCalledWith(
      "/workspaces/ws-1/projects/proj-1/tasks/task-1",
      payload,
    );
    expect(result).toEqual({ ...MOCK_TASK, title: "Updated title" });
  });

  it("throws on API error", async () => {
    vi.mocked(api.patch).mockRejectedValueOnce(new Error("Forbidden"));

    await expect(
      updateTask(WORKSPACE_ID, PROJECT_ID, TASK_ID, { title: "X" }),
    ).rejects.toThrow("Forbidden");
  });
});

describe("deleteTask", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls DELETE /workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}", async () => {
    vi.mocked(api.delete).mockResolvedValueOnce({});

    await deleteTask(WORKSPACE_ID, PROJECT_ID, TASK_ID);

    expect(api.delete).toHaveBeenCalledWith(
      "/workspaces/ws-1/projects/proj-1/tasks/task-1",
    );
  });

  it("throws on API error", async () => {
    vi.mocked(api.delete).mockRejectedValueOnce(new Error("Not found"));

    await expect(
      deleteTask(WORKSPACE_ID, PROJECT_ID, TASK_ID),
    ).rejects.toThrow("Not found");
  });
});
