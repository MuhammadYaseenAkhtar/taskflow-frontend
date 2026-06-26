import { useQuery } from "@tanstack/react-query";

import { getDashboard } from "@/features/dashboard/api/dashboard.api";
import type { DashboardData } from "@/features/dashboard/api/dashboard.api";

/**
 * Fetches the workspace dashboard — summary stats and recent tasks.
 *
 * Only enabled when `workspaceId` is truthy.
 */
export function useWorkspaceDashboard(workspaceId: string | undefined) {
  const { data, isLoading, error } = useQuery<DashboardData>({
    queryKey: ["workspaces", workspaceId, "dashboard"],
    queryFn: () => getDashboard(workspaceId!),
    enabled: !!workspaceId,
    staleTime: 1000 * 60 * 2,
  });

  return { data, isLoading, error };
}
