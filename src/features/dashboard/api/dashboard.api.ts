import { api } from "@/lib/axios";

/** Task object in the dashboard response. */
export interface DashboardTaskItem {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  status: string;
  priority: string;
  assigneeId: string | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Summary section of the dashboard response. */
export interface DashboardSummary {
  totalProjects: number;
  totalMembers: number;
  overdueTasks: number;
  taskCounts: Record<string, number>;
}

/** Full dashboard response data. */
export interface DashboardData {
  summary: DashboardSummary;
  recentTasks: DashboardTaskItem[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

/** Shape of the raw API response. */
interface DashboardApiResponse {
  success: boolean;
  message: string;
  data: DashboardData;
  meta: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

/**
 * Fetch the workspace dashboard — summary stats and recent tasks.
 *
 * Calls GET /workspaces/{workspaceId}/dashboard.
 */
export async function getDashboard(
  workspaceId: string,
  params?: { page?: number; limit?: number },
): Promise<DashboardData> {
  const { data } = await api.get<DashboardApiResponse>(
    `/workspaces/${workspaceId}/dashboard`,
    { params },
  );
  return data.data;
}
