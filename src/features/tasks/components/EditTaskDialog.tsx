import { useForm, Controller } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { ApiError } from "@/lib/api-error";
import { getProjectMembers } from "@/features/projectMembers/api/projectMembers.api";
import { updateTask, type UpdateTaskPayload } from "@/features/tasks/api/tasks.api";
import type { TaskItem } from "@/features/tasks/schemas/tasks.schemas";
import {
  updateTaskSchema,
  type UpdateTaskFormData,
} from "@/features/tasks/schemas/tasks.schemas";

interface EditTaskDialogProps {
  task: TaskItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  projectId: string;
  currentUserId: string;
  isOwner: boolean;
}

/**
 * Edit task dialog.
 *
 * Pre-filled with the task's current values. Respects the backend's
 * field-level permission enforcement:
 * - Owner:  can update everything
 * - Creator: can update everything except assigneeId
 * - Assignee: can only update status
 */
export function EditTaskDialog({
  task,
  open,
  onOpenChange,
  workspaceId,
  projectId,
  currentUserId,
  isOwner,
}: EditTaskDialogProps) {
  const queryClient = useQueryClient();

  const isCreator = task.createdById === currentUserId;
  const isAssigneeOnly = !isCreator && !isOwner && task.assigneeId === currentUserId;

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<UpdateTaskFormData>({
    resolver: zodResolver(updateTaskSchema),
    defaultValues: {
      title: task.title,
      description: task.description ?? "",
      priority: task.priority,
      status: task.status,
      assigneeId: task.assigneeId ?? "",
      dueDate: task.dueDate
        ? format(new Date(task.dueDate), "yyyy-MM-dd")
        : "",
    },
  });

  // Fetch project members for the assignee picker.
  const { data: projectMembers, isLoading: membersLoading } = useQuery({
    queryKey: ["projectMembers", workspaceId, projectId],
    queryFn: () => getProjectMembers(workspaceId, projectId),
    enabled: open && !!workspaceId && !!projectId,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: (formData: UpdateTaskFormData) => {
      const payload: Partial<UpdateTaskPayload> = {};

      // Owner or creator: can update title, description, priority,
      // assigneeId (owner only), and dueDate
      if (!isAssigneeOnly) {
        payload.title = formData.title;

        if (formData.description) {
          payload.description = formData.description;
        }

        payload.priority = formData.priority;

        // Only owner can reassign; creators cannot change assigneeId
        if (
          isOwner &&
          formData.assigneeId !== (task.assigneeId ?? "")
        ) {
          payload.assigneeId = formData.assigneeId || null;
        }

        // Due date (if changed)
        if (
          formData.dueDate !==
          (task.dueDate
            ? format(new Date(task.dueDate), "yyyy-MM-dd")
            : "")
        ) {
          payload.dueDate = formData.dueDate
            ? `${formData.dueDate}T00:00:00.000Z`
            : null;
        }
      }

      // Everyone can update status (if changed)
      if (formData.status !== task.status) {
        payload.status = formData.status;
      }

      return updateTask(workspaceId, projectId, task.id, payload);
    },
    onSuccess: () => {
      toast.success("Task updated!");
      queryClient.invalidateQueries({
        queryKey: ["tasks", workspaceId, projectId],
      });
      // Also invalidate the board cache and dashboard if they exist
      queryClient.invalidateQueries({
        queryKey: ["tasks-kanban", workspaceId, projectId],
      });
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceId, "dashboard"],
      });
      onOpenChange(false);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.status === 422 && err.data?.errors) {
          const fieldErrors = err.data.errors as Array<{
            path: string;
            message: string;
          }>;
          let hasFieldError = false;
          for (const fe of fieldErrors) {
            if (fe.path === "title") {
              setError("title", { message: fe.message });
              hasFieldError = true;
            } else if (fe.path === "description") {
              setError("description", { message: fe.message });
              hasFieldError = true;
            } else if (fe.path === "assigneeId") {
              setError("assigneeId", { message: fe.message });
              hasFieldError = true;
            }
          }
          if (!hasFieldError) {
            toast.error("Validation failed. Check your input.");
          }
        } else {
          toast.error(err.message);
        }
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });

  const onSubmit = (data: UpdateTaskFormData) => {
    // Guard: only check fields the user is allowed to change
    const hasChanges = isAssigneeOnly
      ? data.status !== task.status
      : isCreator && !isOwner
        ? data.title !== task.title ||
          data.description !== (task.description ?? "") ||
          data.priority !== task.priority ||
          data.status !== task.status ||
          data.dueDate !==
            (task.dueDate
              ? format(new Date(task.dueDate), "yyyy-MM-dd")
              : "")
        : data.title !== task.title ||
          data.description !== (task.description ?? "") ||
          data.priority !== task.priority ||
          data.status !== task.status ||
          data.assigneeId !== (task.assigneeId ?? "") ||
          data.dueDate !==
            (task.dueDate
              ? format(new Date(task.dueDate), "yyyy-MM-dd")
              : "");

    if (!hasChanges) {
      onOpenChange(false);
      return;
    }

    mutate(data);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) reset();
    onOpenChange(open);
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="max-h-[90vh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>Edit task</AlertDialogTitle>
          <AlertDialogDescription>
            {isAssigneeOnly
              ? "As an assignee, you can only update the task status."
              : "Update the task details below."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="space-y-4">
            {/* ── Title ── */}
            <div className="space-y-2">
              <Label htmlFor="edit-task-title">Title</Label>
              <Input
                id="edit-task-title"
                placeholder="Task title"
                disabled={isAssigneeOnly}
                aria-invalid={!!errors.title}
                {...register("title")}
              />
              {errors.title && (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {errors.title.message}
                </p>
              )}
            </div>

            {/* ── Description ── */}
            <div className="space-y-2">
              <Label htmlFor="edit-task-description">
                Description{" "}
                <span className="text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="edit-task-description"
                placeholder="Brief description of the task"
                disabled={isAssigneeOnly}
                aria-invalid={!!errors.description}
                {...register("description")}
              />
              {errors.description && (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>

            {/* ── Priority ── */}
            <div className="space-y-2">
              <Label htmlFor="edit-task-priority">Priority</Label>
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isAssigneeOnly}
                  >
                    <SelectTrigger id="edit-task-priority">
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {/* ── Status ── */}
            <div className="space-y-2">
              <Label htmlFor="edit-task-status">Status</Label>
              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="edit-task-status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TODO">Todo</SelectItem>
                      <SelectItem value="IN_PROGRESS">In progress</SelectItem>
                      <SelectItem value="DONE">Done</SelectItem>
                      <SelectItem value="CANCELLED">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {/* ── Assignee ── */}
            <div className="space-y-2">
              <Label htmlFor="edit-task-assignee">
                Assignee{" "}
                <span className="text-muted-foreground">(optional)</span>
              </Label>
              <Controller
                name="assigneeId"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isAssigneeOnly || (isCreator && !isOwner)}
                  >
                    <SelectTrigger id="edit-task-assignee">
                      <SelectValue placeholder="Unassigned" />
                    </SelectTrigger>
                    <SelectContent>
                      {membersLoading ? (
                        <div className="px-2 py-4 text-center text-xs text-muted-foreground">
                          Loading members…
                        </div>
                      ) : (
                        <>
                          <SelectItem value="">None</SelectItem>
                          {projectMembers?.map((m) => (
                            <SelectItem key={m.id} value={m.id}>
                              {m.name}
                            </SelectItem>
                          ))}
                        </>
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {/* ── Due date ── */}
            <div className="space-y-2">
              <Label htmlFor="edit-task-due-date">
                Due date{" "}
                <span className="text-muted-foreground">(optional)</span>
              </Label>
              <Controller
                name="dueDate"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    value={field.value ? new Date(field.value) : undefined}
                    onChange={(date) =>
                      field.onChange(
                        date ? format(date, "yyyy-MM-dd") : "",
                      )
                    }
                    placeholder="Pick a due date"
                    disabled={isAssigneeOnly}
                  />
                )}
              />
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer" type="button">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              type="submit"
              disabled={isSubmitting || isPending}
              className="cursor-pointer"
            >
              {isSubmitting || isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving…
                </>
              ) : (
                "Save changes"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
