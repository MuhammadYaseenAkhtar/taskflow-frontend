import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Loader2, Plus } from "lucide-react";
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
import { Button } from "@/components/ui/button";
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
import { createTask } from "@/features/tasks/api/tasks.api";
import {
  createTaskSchema,
  type CreateTaskFormData,
} from "@/features/tasks/schemas/tasks.schemas";

interface CreateTaskDialogProps {
  workspaceId: string;
  projectId: string;
}

/**
 * Create task dialog.
 *
 * Shows a form with title, description, priority, assignee, and due date.
 * On submit, creates the task and invalidates the tasks cache.
 */
export function CreateTaskDialog({
  workspaceId,
  projectId,
}: CreateTaskDialogProps) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<CreateTaskFormData>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "MEDIUM",
      assigneeId: "",
      dueDate: "",
    },
  });

  // Fetch project members for the assignee picker.
  const { data: projectMembers, isLoading: membersLoading } = useQuery({
    queryKey: ["projectMembers", workspaceId, projectId],
    queryFn: () => getProjectMembers(workspaceId, projectId),
    enabled: open && !!workspaceId && !!projectId,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: (formData: CreateTaskFormData) =>
      createTask(workspaceId, projectId, {
        title: formData.title,
        ...(formData.description ? { description: formData.description } : {}),
        ...(formData.priority ? { priority: formData.priority } : {}),
        ...(formData.assigneeId ? { assigneeId: formData.assigneeId } : {}),
        ...(formData.dueDate ? { dueDate: formData.dueDate } : {}),
      }),
    onSuccess: () => {
      toast.success("Task created!");
      queryClient.invalidateQueries({
        queryKey: ["tasks", workspaceId, projectId],
      });
      reset();
      setOpen(false);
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
            } else if (fe.path === "dueDate") {
              setError("dueDate", { message: fe.message });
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

  const onSubmit = (data: CreateTaskFormData) => {
    mutate(data);
  };

  const handleOpenChange = (open: boolean) => {
    setOpen(open);
    if (!open) reset();
  };

  return (
    <>
      <Button
        variant="default"
        size="sm"
        onClick={() => setOpen(true)}
        className="cursor-pointer"
      >
        <Plus className="size-4" />
        Add task
      </Button>

      <AlertDialog open={open} onOpenChange={handleOpenChange}>
        <AlertDialogContent size="sm" className="max-h-[90vh] overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>Create task</AlertDialogTitle>
            <AlertDialogDescription>
              Add a new task to this project.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <div className="space-y-4">
              {/* ── Title ── */}
              <div className="space-y-2">
                <Label htmlFor="task-title">Title</Label>
                <Input
                  id="task-title"
                  placeholder="Task title"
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
                <Label htmlFor="task-description">
                  Description{" "}
                  <span className="text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="task-description"
                  placeholder="Brief description of the task"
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
                <Label htmlFor="task-priority">Priority</Label>
                <Controller
                  name="priority"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="task-priority">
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

              {/* ── Assignee ── */}
              <div className="space-y-2">
                <Label htmlFor="task-assignee">
                  Assignee{" "}
                  <span className="text-muted-foreground">(optional)</span>
                </Label>
                <Controller
                  name="assigneeId"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="task-assignee">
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
                <Label htmlFor="task-due-date">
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
                          date
                            ? format(date, "yyyy-MM-dd")
                            : "",
                        )
                      }
                      placeholder="Pick a due date"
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
                    Creating…
                  </>
                ) : (
                  "Create"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
