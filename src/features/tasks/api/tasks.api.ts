import { api } from "@/lib/axios";
import type { TaskItem } from "@/features/tasks/schemas/tasks.schemas";

/** Pagination metadata returned by the list endpoint. */
interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

/** Public pagination metadata type for consumers. */
export type TasksPagination = PaginationMeta;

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

/** Paginated tasks result returned by `getTasks`. */
export interface GetTasksResult {
  items: TaskItem[];
  meta: TasksPagination;
}

/**
 * Fetch a paginated list of tasks for a project.
 *
 * Calls GET /workspaces/{workspaceId}/projects/{projectId}/tasks with
 * optional `filters` (status, priority, assignee, page, limit)
 * forwarded as query parameters. Returns the current page of tasks
 * along with pagination metadata.
 */
export async function getTasks(
  workspaceId: string,
  projectId: string,
  filters?: TaskFilters,
): Promise<GetTasksResult> {
  const { data } = await api.get<GetTasksApiResponse>(
    `/workspaces/${workspaceId}/projects/${projectId}/tasks`,
    { params: filters },
  );
  return {
    items: data.data,
    meta: data.meta ?? {
      page: filters?.page ?? 1,
      limit: filters?.limit ?? 20,
      totalItems: data.data.length,
      totalPages: 1,
    },
  };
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
