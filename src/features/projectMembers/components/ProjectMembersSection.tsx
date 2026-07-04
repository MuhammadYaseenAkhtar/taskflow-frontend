import { useState } from "react";
import { Loader2, Trash2, Users, UserPlus, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AssignProjectMemberDialog } from "@/features/projectMembers/components/AssignProjectMemberDialog";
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
import { getProjectMembers, removeProjectMember } from "@/features/projectMembers/api/projectMembers.api";
import type { ProjectMemberItem } from "@/features/projectMembers/schemas/projectMembers.schemas";

/** Placeholder skeleton rows for the loading state. */
const SKELETON_ROWS = 3;

interface ProjectMembersSectionProps {
  workspaceId: string;
  projectId: string;
  isOwner: boolean;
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
  isOwner,
}: ProjectMembersSectionProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [assignOpen, setAssignOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<ProjectMemberItem | null>(null);

  const { mutate: removeMutate, isPending: isRemoving } = useMutation({
    mutationFn: (userId: string) =>
      removeProjectMember(workspaceId, projectId, userId),
    onSuccess: () => {
      toast.success("Member removed from project.");
      queryClient.invalidateQueries({
        queryKey: ["projectMembers", workspaceId, projectId],
      });
      setMemberToRemove(null);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        toast.error(err.message);
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });

  const handleRemove = (userId: string) => {
    removeMutate(userId);
  };

  const { data: members, isLoading, isError, error } = useQuery({
    queryKey: ["projectMembers", workspaceId, projectId],
    queryFn: () => getProjectMembers(workspaceId, projectId),
    enabled: !!workspaceId && !!projectId,
  });

  const memberCount = members?.length ?? 0;
  const assignedMemberIds = (members ?? []).map((m) => m.id);

  // ── Heading row (shared by all states) ──
  const heading = (
    <div className="mb-6 flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Users className="size-4 text-muted-foreground" />
        Members
        {!isLoading && (
          <span className="text-muted-foreground text-xs font-normal tabular-nums">
            ({memberCount})
          </span>
        )}
      </h2>
      {isOwner && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0 cursor-pointer"
          onClick={() => setAssignOpen(true)}
        >
          <UserPlus className="size-4" />
          Assign members
        </Button>
      )}
    </div>
  );

  // ── Loading state ──
  if (isLoading) {
    return (
      <>
        {heading}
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
        <AssignProjectMemberDialog
          open={assignOpen}
          onOpenChange={setAssignOpen}
          workspaceId={workspaceId}
          projectId={projectId}
          assignedMemberIds={assignedMemberIds}
        />
      </>
    );
  }

  // ── Error state ──
  if (isError) {
    return (
      <>
        {heading}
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
        <AssignProjectMemberDialog
          open={assignOpen}
          onOpenChange={setAssignOpen}
          workspaceId={workspaceId}
          projectId={projectId}
          assignedMemberIds={assignedMemberIds}
        />
      </>
    );
  }

  // ── Empty state ──
  if (!members || members.length === 0) {
    return (
      <>
        {heading}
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
        <AssignProjectMemberDialog
          open={assignOpen}
          onOpenChange={setAssignOpen}
          workspaceId={workspaceId}
          projectId={projectId}
          assignedMemberIds={assignedMemberIds}
        />
      </>
    );
  }

  // ── List state ──
  return (
    <>
      {heading}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
              <Users className="size-5 text-primary" />
            </div>
            <div>
              <CardTitle>Members</CardTitle>
              <CardDescription>
                {memberCount}{" "}
                {memberCount === 1 ? "member" : "members"} on this project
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

                  {isOwner && !isSelf && (
                    <button
                      type="button"
                      onClick={() => setMemberToRemove(member)}
                      className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                      title="Remove member"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* ── Remove member confirmation dialog ── */}
          <AlertDialog
            open={!!memberToRemove}
            onOpenChange={(open) => {
              if (!open) setMemberToRemove(null);
            }}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogMedia className="bg-destructive/10 text-destructive">
                  <Trash2 className="size-5" />
                </AlertDialogMedia>
                <AlertDialogTitle>Remove member</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to remove{" "}
                  <strong>{memberToRemove?.name}</strong> from this project?
                  This will also unassign any tasks they were working on.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="cursor-pointer" type="button">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={isRemoving}
                  onClick={() => {
                    if (memberToRemove) handleRemove(memberToRemove.id);
                  }}
                  className="cursor-pointer"
                >
                  {isRemoving ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Removing…
                    </>
                  ) : (
                    <>
                      <Trash2 className="size-4" />
                      Remove
                    </>
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* ── Non-owner restricted message ── */}
          {!isOwner && (
            <p className="mt-4 text-xs text-muted-foreground text-center">
              Only workspace owners can remove members.
            </p>
          )}
        </CardContent>
        </Card>
        <AssignProjectMemberDialog
          open={assignOpen}
          onOpenChange={setAssignOpen}
          workspaceId={workspaceId}
          projectId={projectId}
          assignedMemberIds={assignedMemberIds}
        />
      </>
  );
}
