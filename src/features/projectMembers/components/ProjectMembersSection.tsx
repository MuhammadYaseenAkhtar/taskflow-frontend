import { Users } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApiError } from "@/lib/api-error";
import { getInitials } from "@/lib/utils";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getProjectMembers } from "@/features/projectMembers/api/projectMembers.api";

/** Placeholder skeleton rows for the loading state. */
const SKELETON_ROWS = 3;

interface ProjectMembersSectionProps {
  workspaceId: string;
  projectId: string;
}

/**
 * Project members section for the project detail page.
 *
 * Shows the members assigned to this project, fetched via TanStack
 * Query from
 * GET /workspaces/{workspaceId}/projects/{projectId}/members.
 */
export function ProjectMembersSection({
  workspaceId,
  projectId,
}: ProjectMembersSectionProps) {
  const { user } = useAuth();
  const { data: members, isLoading, isError, error } = useQuery({
    queryKey: ["projectMembers", workspaceId, projectId],
    queryFn: () => getProjectMembers(workspaceId, projectId),
    enabled: !!workspaceId && !!projectId,
  });

  // ── Loading state ──
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted">
              <Users className="size-5 text-muted-foreground" />
            </div>
            <div>
              <CardTitle>Members</CardTitle>
              <CardDescription>Loading members…</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {Array.from({ length: SKELETON_ROWS }).map((_, i) => (
              <div
                key={i}
                className="flex animate-pulse items-center gap-3 rounded-lg px-3 py-2.5"
              >
                <div className="size-9 rounded-full bg-muted" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-32 rounded bg-muted" />
                  <div className="h-3 w-48 rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  // ── Error state ──
  if (isError) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted">
              <Users className="size-5 text-muted-foreground" />
            </div>
            <div>
              <CardTitle>Members</CardTitle>
              <CardDescription>Project members</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-dashed p-6 text-center">
            <p className="text-sm text-destructive">
              {error instanceof ApiError
                ? error.message
                : "Failed to load members"}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // ── Empty state ──
  if (!members || members.length === 0) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted">
              <Users className="size-5 text-muted-foreground" />
            </div>
            <div>
              <CardTitle>Members</CardTitle>
              <CardDescription>Project members</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center">
            <Users className="size-8 text-muted-foreground/50" />
            <div>
              <p className="text-sm font-medium text-foreground">
                No members yet
              </p>
              <p className="text-muted-foreground mt-0.5 text-xs">
                Members will appear here once they are assigned to this
                project.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // ── List state ──
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
            <Users className="size-5 text-primary" />
          </div>
          <div>
            <CardTitle>Members</CardTitle>
            <CardDescription>
              {members.length}{" "}
              {members.length === 1 ? "member" : "members"} on this project
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-1">
          {members.map((member) => {
            const initials = getInitials(member.name);
            const isSelf = user
              ? member.email.toLowerCase() === user.email.toLowerCase()
              : false;

            return (
              <div
                key={member.id}
                className="flex items-center justify-between rounded-lg px-3 py-2.5 ring-1 ring-foreground/5 transition-shadow duration-200 hover:ring-foreground/10"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {/* Avatar */}
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary select-none">
                    {initials}
                  </div>

                  {/* Name + email */}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {member.name}
                      {isSelf && (
                        <span className="text-muted-foreground ml-1 text-xs font-normal">
                          (you)
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {member.email}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
