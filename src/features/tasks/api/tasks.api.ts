import { api } from "@/lib/axios";
import type { TaskItem } from "@/features/tasks/schemas/tasks.schemas";

/** Pagination metadata returned by the list endpoint. */
interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

/** Shape of the get tasks API response. */
interface GetTasksApiResponse {
  success: boolean;
  message: string;
  data: TaskItem[];
  meta?: PaginationMeta;
}

/** Optional query params for filtering the task list server-side. */
export interface TaskFilters {
  status?: "TODO" | "IN_PROGRESS" | "DONE" | "CANCELLED";
  priority?: "LOW" | "MEDIUM" | "HIGH";
  assigneeId?: string;
  page?: number;
  limit?: number;
}

/**
 * Fetch all tasks for a project.
 *
 * Calls GET /workspaces/{workspaceId}/projects/{projectId}/tasks.
 * Accepts optional `filters` to narrow results server-side.
 * Returns the task array (the caller can inspect `meta` for pagination
 * if needed via the returned response wrapper).
 */
export async function getTasks(
  workspaceId: string,
  projectId: string,
  filters?: TaskFilters,
): Promise<TaskItem[]> {
  const { data } = await api.get<GetTasksApiResponse>(
    `/workspaces/${workspaceId}/projects/${projectId}/tasks`,
    { params: filters },
  );
  return data.data;
}

// ── Delete ──

/**
 * Delete a task.
 *
 * Calls DELETE /workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}.
 */
export async function deleteTask(
  workspaceId: string,
  projectId: string,
  taskId: string,
): Promise<void> {
  await api.delete(
    `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}`,
  );
}

// ── Create ──

/** Shape of the create task API response. */
interface CreateTaskApiResponse {
  success: boolean;
  message: string;
  data: TaskItem;
}

/**
 * Payload for creating a task.
 *
 * Empty-string fields should be converted to `null` or `undefined`
 * by the mutation layer before calling this function.
 */
export interface CreateTaskPayload {
  title: string;
  description?: string | null;
  priority?: "LOW" | "MEDIUM" | "HIGH";
  assigneeId?: string | null;
  dueDate?: string | null;
}

/**
 * Create a task in a project.
 *
 * Calls POST /workspaces/{workspaceId}/projects/{projectId}/tasks.
 * Returns the created task.
 */
export async function createTask(
  workspaceId: string,
  projectId: string,
  payload: CreateTaskPayload,
): Promise<TaskItem> {
  const { data } = await api.post<CreateTaskApiResponse>(
    `/workspaces/${workspaceId}/projects/${projectId}/tasks`,
    payload,
  );
  return data.data;
}

// ── Update ──

/** Shape of the update task API response. */
interface UpdateTaskApiResponse {
  success: boolean;
  message: string;
  data: TaskItem;
}

/**
 * Payload for updating a task.
 *
 * Empty-string fields should be converted to `null` or `undefined`
 * by the mutation layer before calling this function.
 */
export interface UpdateTaskPayload {
  title: string;
  description?: string | null;
  priority: "LOW" | "MEDIUM" | "HIGH";
  status: "TODO" | "IN_PROGRESS" | "DONE" | "CANCELLED";
  assigneeId?: string | null;
  dueDate?: string | null;
}

/**
 * Update a task in a project.
 *
 * Calls PATCH /workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}.
 * Returns the updated task.
 */
export async function updateTask(
  workspaceId: string,
  projectId: string,
  taskId: string,
  payload: Partial<UpdateTaskPayload>,
): Promise<TaskItem> {
  const { data } = await api.patch<UpdateTaskApiResponse>(
    `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}`,
    payload,
  );
  return data.data;
}
