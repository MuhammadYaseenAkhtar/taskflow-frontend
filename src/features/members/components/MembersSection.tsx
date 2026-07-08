import { Loader2, Trash2, X, Users } from "lucide-react";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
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
import { getMembers, removeMember } from "@/features/members/api/members.api";
import type { MemberItem } from "@/features/members/schemas/members.schemas";

/** Placeholder skeleton rows for the loading state. */
const SKELETON_ROWS = 3;

interface MembersSectionProps {
  workspaceId: string;
  isOwner: boolean;
}

/**
 * Members section for the workspace detail page.
 *
 * Shows the current workspace members with their roles.
 * Owners can remove members (except themselves).
 *
 * Data is fetched via TanStack Query and cached under ["members", workspaceId].
 */
export function MembersSection({ workspaceId, isOwner }: MembersSectionProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [memberToRemove, setMemberToRemove] = useState<MemberItem | null>(null);

  const {
    data: members,
    isLoading,
    isError,
    error,
  } = useQuery<MemberItem[]>({
    queryKey: ["members", workspaceId],
    queryFn: () => getMembers(workspaceId),
  });

  const { mutate: removeMutate, isPending: isRemoving } = useMutation({
    mutationFn: (userId: string) => removeMember(workspaceId, userId),
    onSuccess: () => {
      toast.success("Member removed from workspace.");
      queryClient.invalidateQueries({ queryKey: ["members", workspaceId] });
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceId, "dashboard"],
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
              <CardDescription>Workspace members</CardDescription>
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
                <div className="h-5 w-16 rounded-full bg-muted" />
              </div>
            ))}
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
              <CardDescription>Workspace members</CardDescription>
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
                Members will appear here once they join the workspace.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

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
              {members.length} {members.length === 1 ? "member" : "members"} in
              this workspace
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* ── Member list ── */}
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

                <div className="flex shrink-0 items-center gap-2">
                  {/* Role badge */}
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      member.role === "OWNER"
                        ? "bg-primary/10 text-primary"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {member.role === "OWNER" ? "Owner" : "Member"}
                  </span>

                  {/* Remove button — owner only, not on themselves */}
                  {isOwner && !isSelf && (
                    <button
                      type="button"
                      onClick={() => setMemberToRemove(member)}
                      className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                      title="Remove member"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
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
                <strong>{memberToRemove?.name}</strong> from this workspace?
                This action cannot be undone — they will need a new invitation
                to rejoin.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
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
  );
}
