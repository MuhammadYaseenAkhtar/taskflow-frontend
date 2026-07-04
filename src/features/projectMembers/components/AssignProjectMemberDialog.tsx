import { useState } from "react";
import { Check, Loader2, UserPlus, Users } from "lucide-react";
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
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ApiError } from "@/lib/api-error";
import { getInitials } from "@/lib/utils";
import { getMembers } from "@/features/members/api/members.api";
import { assignProjectMember } from "@/features/projectMembers/api/projectMembers.api";
import type { MemberItem } from "@/features/members/schemas/members.schemas";

interface AssignProjectMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  projectId: string;
  assignedMemberIds: string[];
}

/**
 * Assign project member dialog.
 *
 * Shows a list of workspace members (excluding already-assigned ones)
 * that the owner can select and assign to the project.
 * On confirm, assigns all selected members via sequential API calls,
 * then invalidates the project members cache.
 */
export function AssignProjectMemberDialog({
  open,
  onOpenChange,
  workspaceId,
  projectId,
  assignedMemberIds,
}: AssignProjectMemberDialogProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: async (userIds: string[]) => {
      const results = await Promise.allSettled(
        userIds.map((userId) =>
          assignProjectMember(workspaceId, projectId, userId),
        ),
      );

      const succeeded = results.filter(
        (r) => r.status === "fulfilled",
      ).length;
      const failed = results.filter(
        (r) => r.status === "rejected",
      ).length;

      const firstRejection = results.find(
        (r): r is PromiseRejectedResult => r.status === "rejected",
      );

      return {
        succeeded,
        failed,
        firstError:
          firstRejection?.reason instanceof ApiError
            ? firstRejection.reason.message
            : undefined,
      };
    },
    onSuccess: ({ succeeded, failed, firstError }) => {
      // Invalidate cache on any success
      if (succeeded > 0) {
        queryClient.invalidateQueries({
          queryKey: ["projectMembers", workspaceId, projectId],
        });
      }

      // Toast
      if (failed === 0) {
        toast.success(
          succeeded === 1
            ? "1 member assigned to project."
            : `${succeeded} members assigned to project.`,
        );
      } else if (succeeded > 0) {
        toast.success(`${succeeded} assigned, ${failed} failed.`);
      } else {
        toast.error(
          firstError ?? "Failed to assign members. Please try again.",
        );
      }

      // Close dialog on any success
      if (succeeded > 0) {
        setSelectedIds([]);
        onOpenChange(false);
      }
    },
  });

  const handleAssign = () => {
    if (selectedIds.length === 0) return;
    mutate(selectedIds);
  };

  const {
    data: workspaceMembers,
    isLoading,
    isError,
    error,
  } = useQuery<MemberItem[]>({
    queryKey: ["members", workspaceId],
    queryFn: () => getMembers(workspaceId),
    enabled: open,
  });

  // Reset selection when dialog opens/closes
  const handleOpenChange = (open: boolean) => {
    if (!open) setSelectedIds([]);
    onOpenChange(open);
  };

  // Filter out members already assigned to this project
  const availableMembers =
    workspaceMembers?.filter(
      (m) => !assignedMemberIds.includes(m.id),
    ) ?? [];

  const toggleMember = (memberId: string) => {
    setSelectedIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    );
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Assign members</AlertDialogTitle>
          <AlertDialogDescription>
            Select workspace members to assign to this project.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {/* ── Loading state ── */}
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        )}

        {/* ── Error state ── */}
        {isError && (
          <div className="rounded-lg border border-dashed p-6 text-center">
            <p className="text-sm text-destructive">
              {error instanceof ApiError
                ? error.message
                : "Failed to load members"}
            </p>
          </div>
        )}

        {/* ── Empty state ── */}
        {!isLoading && !isError && availableMembers.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center">
            <Users className="size-8 text-muted-foreground/50" />
            <div>
              <p className="text-sm font-medium text-foreground">
                No members available
              </p>
              <p className="text-muted-foreground mt-0.5 text-xs">
                {workspaceMembers && workspaceMembers.length === 0
                  ? "Invite members to this workspace first."
                  : "All workspace members are already assigned to this project."}
              </p>
            </div>
          </div>
        )}

        {/* ── List state ── */}
        {!isLoading && !isError && availableMembers.length > 0 && (
          <div className="-mx-4 max-h-64 space-y-0.5 overflow-y-auto px-4">
            {availableMembers.map((member) => {
              const isSelected = selectedIds.includes(member.id);
              const initials = getInitials(member.name);

              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => toggleMember(member.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-all cursor-pointer ${
                    isSelected
                      ? "bg-primary/10 ring-1 ring-primary/30"
                      : "ring-1 ring-foreground/5 hover:ring-foreground/10"
                  }`}
                >
                  {/* Avatar */}
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary select-none">
                    {initials}
                  </div>

                  {/* Name + email */}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {member.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {member.email}
                    </p>
                  </div>

                  {/* Checkmark */}
                  <div
                    className={`flex size-5 shrink-0 items-center justify-center rounded-full transition-colors ${
                      isSelected
                        ? "bg-primary text-primary-foreground"
                        : "border border-muted-foreground/30"
                    }`}
                  >
                    {isSelected && <Check className="size-3" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel className="cursor-pointer" type="button">
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            type="button"
            disabled={selectedIds.length === 0 || isPending}
            onClick={handleAssign}
            className="cursor-pointer"
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Assigning…
              </>
            ) : (
              <>
                <UserPlus className="size-4" />
                Assign
                {selectedIds.length > 0 && ` (${selectedIds.length})`}
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
