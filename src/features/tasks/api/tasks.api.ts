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

/**
 * Fetch all tasks for a project.
 *
 * Calls GET /workspaces/{workspaceId}/projects/{projectId}/tasks.
 * Returns the task array (the caller can inspect `meta` for pagination
 * if needed via the returned response wrapper).
 */
export async function getTasks(
  workspaceId: string,
  projectId: string,
): Promise<TaskItem[]> {
  const { data } = await api.get<GetTasksApiResponse>(
    `/workspaces/${workspaceId}/projects/${projectId}/tasks`,
  );
  return data.data;
}
