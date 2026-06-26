import { useQuery } from "@tanstack/react-query";

import { listWorkspaces } from "@/features/workspaces/api/workspace.api";

/**
 * Fetches all accessible workspaces and computes aggregate stats.
 *
 * Returns the raw workspace list plus pre-computed counts for
 * the dashboard stat cards.
 */
export function useWorkspaceStats() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["workspaces"],
    queryFn: listWorkspaces,
    staleTime: 1000 * 60 * 2,
  });

  const workspaces = data ?? [];

  const owned = workspaces.filter((w) => w.role === "OWNER").length;
  const member = workspaces.filter((w) => w.role === "MEMBER").length;

  return {
    workspaces,
    total: workspaces.length,
    owned,
    member,
    isLoading,
    error,
  };
}
