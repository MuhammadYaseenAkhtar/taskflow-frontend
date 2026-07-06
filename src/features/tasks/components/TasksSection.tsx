import { useState, type ReactNode } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  ListTodo,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useSearchParams } from "react-router";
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError } from "@/lib/api-error";
import { getInitials } from "@/lib/utils";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getProjectMembers } from "@/features/projectMembers/api/projectMembers.api";
import {
  deleteTask,
  getTasks,
  type TaskFilters,
  type TasksPagination,
} from "@/features/tasks/api/tasks.api";
import { CreateTaskDialog } from "@/features/tasks/components/CreateTaskDialog";
import { EditTaskDialog } from "@/features/tasks/components/EditTaskDialog";
import type { TaskItem, TaskPriority, TaskStatus } from "@/features/tasks/schemas/tasks.schemas";

/** Placeholder skeleton rows for the loading state. */
const SKELETON_ROWS = 3;

interface TasksSectionProps {
  workspaceId: string;
  projectId: string;
  isOwner: boolean;
}

// ── Status config ──

const STATUS_CONFIG: Record<
  TaskStatus,
  { label: string; color: string; dotBg: string }
> = {
  TODO: {
    label: "Todo",
    color:
      "bg-muted text-muted-foreground",
    dotBg: "bg-muted",
  },
  IN_PROGRESS: {
    label: "In progress",
    color:
      "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    dotBg: "bg-blue-500",
  },
  DONE: {
    label: "Done",
    color:
      "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    dotBg: "bg-green-500",
  },
  CANCELLED: {
    label: "Cancelled",
    color:
      "bg-muted text-muted-foreground line-through",
    dotBg: "bg-muted",
  },
};

// ── Priority config ──

const PRIORITY_CONFIG: Record<
  TaskPriority,
  { label: string; color: string }
> = {
  LOW: {
    label: "Low",
    color:
      "bg-muted text-muted-foreground",
  },
  MEDIUM: {
    label: "Medium",
    color:
      "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  HIGH: {
    label: "High",
    color:
      "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  },
};

/**
 * Tasks section for the project detail page.
 *
 * Shows the tasks belonging to this project, fetched via TanStack
 * Query from GET /workspaces/{workspaceId}/projects/{projectId}/tasks.
 */
export function TasksSection({
  workspaceId,
  projectId,
  isOwner,
}: TasksSectionProps) {
  const queryClient = useQueryClient();
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [deleteTaskId, setDeleteTaskId] = useState<string | null>(null);

  // ── Filter state (synced to URL search params) ──
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get("status") ?? "";
  const priorityFilter = searchParams.get("priority") ?? "";
  const assigneeFilter = searchParams.get("assignee") ?? "";

  // ── Pagination state (synced to URL search params) ──
  // Page is omitted from the URL when it would be 1, keeping URLs clean.
  const PAGE_LIMIT = 20;
  const pageParam = searchParams.get("page");
  const currentPage = Math.max(
    1,
    Number.parseInt(pageParam ?? "1", 10) || 1,
  );

  /**
   * Update a single URL search param (deletes it when value is empty).
   * Resets the page to 1 so users don't get stranded on a now-empty page.
   */
  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.delete("page");
    setSearchParams(next, { replace: true });
  };

  const { user } = useAuth();
  const currentUserId = user?.id;

  // Resolve the assignee filter to an actual user ID for the API.
  // "__me__" is a sentinel that maps to the current authenticated user.
  const resolvedAssigneeId =
    assigneeFilter === "__me__"
      ? currentUserId
      : assigneeFilter || undefined;

  const filters: TaskFilters = {
    ...(statusFilter && { status: statusFilter as TaskFilters["status"] }),
    ...(priorityFilter && {
      priority: priorityFilter as TaskFilters["priority"],
    }),
    ...(resolvedAssigneeId && { assigneeId: resolvedAssigneeId }),
    page: currentPage,
    limit: PAGE_LIMIT,
  };

  const hasActiveFilters = !!statusFilter || !!priorityFilter || !!assigneeFilter;

  const clearFilters = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("status");
    next.delete("priority");
    next.delete("assignee");
    next.delete("page");
    setSearchParams(next, { replace: true });
  };

  /**
   * Navigate to a specific page. Page 1 is omitted from the URL to keep
   * links short; other pages are stored as `?page=N`.
   */
  const goToPage = (page: number) => {
    const next = new URLSearchParams(searchParams);
    if (page <= 1) {
      next.delete("page");
    } else {
      next.set("page", String(page));
    }
    setSearchParams(next, { replace: true });
  };

  const {
    data: tasksPage,
    isLoading,
    isError,
    error,
    isFetching,
  } = useQuery<{ items: TaskItem[]; meta: TasksPagination }>({
    queryKey: [
      "tasks",
      workspaceId,
      projectId,
      statusFilter || "all",
      priorityFilter || "all",
      assigneeFilter || "all",
      currentPage,
    ],
    queryFn: () => getTasks(workspaceId, projectId, filters),
    enabled: !!workspaceId && !!projectId,
    placeholderData: keepPreviousData,
  });

  const tasks = tasksPage?.items;
  const totalItems = tasksPage?.meta.totalItems ?? 0;
  const totalPages = tasksPage?.meta.totalPages ?? 1;
  const hasPrevPage = currentPage > 1;
  const hasNextPage = currentPage < totalPages;

  // Range shown on the current page ("Showing X–Y of Z").
  const rangeStart = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_LIMIT + 1;
  const rangeEnd = Math.min(currentPage * PAGE_LIMIT, totalItems);

  // Fetch project members so we can enrich assignee display.
  const { data: projectMembers } = useQuery({
    queryKey: ["projectMembers", workspaceId, projectId],
    queryFn: () => getProjectMembers(workspaceId, projectId),
    enabled: !!workspaceId && !!projectId,
  });

  const memberById = new Map(
    (projectMembers ?? []).map((m) => [m.id, m]),
  );

  // ── Delete task mutation ──

  const { mutate: handleDelete, isPending: isDeleting } = useMutation({
    mutationFn: (taskId: string) =>
      deleteTask(workspaceId, projectId, taskId),
    onSuccess: () => {
      toast.success("Task deleted");
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId, projectId] });
      setDeleteTaskId(null);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        toast.error(err.message);
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });

  /** Shared filter bar rendered inside the card (above task rows). */
  const filterBar = (
    <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-border pb-4">
      {/* Status filter */}
      <Select
        value={statusFilter}
        onValueChange={(v) => setFilter("status", v)}
      >
        <SelectTrigger className="h-8 w-[130px] text-xs">
          <SelectValue placeholder="All statuses" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">All statuses</SelectItem>
          <SelectItem value="TODO">Todo</SelectItem>
          <SelectItem value="IN_PROGRESS">In progress</SelectItem>
          <SelectItem value="DONE">Done</SelectItem>
          <SelectItem value="CANCELLED">Cancelled</SelectItem>
        </SelectContent>
      </Select>

      {/* Priority filter */}
      <Select
        value={priorityFilter}
        onValueChange={(v) => setFilter("priority", v)}
      >
        <SelectTrigger className="h-8 w-[130px] text-xs">
          <SelectValue placeholder="All priorities" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">All priorities</SelectItem>
          <SelectItem value="LOW">Low</SelectItem>
          <SelectItem value="MEDIUM">Medium</SelectItem>
          <SelectItem value="HIGH">High</SelectItem>
        </SelectContent>
      </Select>

      {/* Assignee filter — person-specific dropdown */}
      <Select
        value={assigneeFilter}
        onValueChange={(v) => setFilter("assignee", v)}
      >
        <SelectTrigger className="h-8 w-[150px] text-xs">
          <SelectValue placeholder="Any assignee" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">Any assignee</SelectItem>
          <SelectItem value="__me__">Assigned to me</SelectItem>
          {projectMembers?.map((m) => (
            <SelectItem key={m.id} value={m.id}>
              {m.name}
              {m.id === currentUserId && " (you)"}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Clear filters */}
      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={clearFilters}
          className="h-8 text-xs text-muted-foreground"
        >
          <X className="mr-1 size-3" />
          Clear
        </Button>
      )}
    </div>
  );

  const totalTaskCount = totalItems;

  // ── Heading row (shared by all states) ──
  const heading = (
    <div className="mb-6 flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <ListTodo className="size-4 text-muted-foreground" />
        Tasks
        {!isLoading && (
          <span className="text-muted-foreground text-xs font-normal tabular-nums">
            ({totalTaskCount})
          </span>
        )}
      </h2>

      <CreateTaskDialog workspaceId={workspaceId} projectId={projectId} />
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
                <ListTodo className="size-5 text-muted-foreground" />
              </div>
              <div>
                <CardTitle>Tasks</CardTitle>
                <CardDescription>Loading tasks…</CardDescription>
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
                    <div className="h-3.5 w-48 rounded bg-muted" />
                    <div className="h-3 w-32 rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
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
                <ListTodo className="size-5 text-muted-foreground" />
              </div>
              <div>
                <CardTitle>Tasks</CardTitle>
                <CardDescription>Project tasks</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-dashed p-6 text-center">
              <p className="text-sm text-destructive">
                {error instanceof ApiError
                  ? error.message
                  : "Failed to load tasks"}
              </p>
            </div>
          </CardContent>
        </Card>
      </>
    );
  }

  // ── Empty / no-results state ──
  if (!tasks || tasks.length === 0) {
    return (
      <>
        {heading}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-muted">
                <ListTodo className="size-5 text-muted-foreground" />
              </div>
              <div>
                <CardTitle>Tasks</CardTitle>
                <CardDescription>Project tasks</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {hasActiveFilters && filterBar}
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center">
              <ListTodo className="size-8 text-muted-foreground/50" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {hasActiveFilters
                    ? "No tasks match your filters"
                    : "No tasks yet"}
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {hasActiveFilters
                    ? "Try adjusting or clearing the filters above."
                    : "Tasks will appear here once they are created."}
                </p>
              </div>
              {hasActiveFilters && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                  className="mt-1 text-xs"
                >
                  Clear filters
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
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
              <ListTodo className="size-5 text-primary" />
            </div>
            <div>
              <CardTitle>Tasks</CardTitle>
              <CardDescription>
                {totalTaskCount === 0
                  ? "No tasks yet"
                  : `${totalTaskCount} ${
                      totalTaskCount === 1 ? "task" : "tasks"
                    } in this project`}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filterBar}
          <div className="space-y-1">
            {tasks.map((task) => {
              const statusCfg = STATUS_CONFIG[task.status];
              const priorityCfg = PRIORITY_CONFIG[task.priority];
              const assignee = task.assigneeId
                ? memberById.get(task.assigneeId)
                : null;

              const canEdit =
                isOwner ||
                task.createdById === currentUserId ||
                task.assigneeId === currentUserId;

              const rowContent: ReactNode = (
                <div className="flex min-w-0 items-center gap-3">
                  {/* Status icon */}
                  <div
                    className={`flex size-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                      task.status === "DONE"
                        ? "bg-green-100 dark:bg-green-900/30"
                        : task.status === "CANCELLED"
                          ? "bg-muted"
                          : "bg-primary/10"
                    }`}
                  >
                    {task.status === "DONE" ? (
                      <CheckCircle2 className="size-4 text-green-600 dark:text-green-400" />
                    ) : task.status === "CANCELLED" ? (
                      <Circle className="size-4 text-muted-foreground/50" />
                    ) : (
                      <Circle className="size-4 text-primary" />
                    )}
                  </div>

                  {/* Title + meta row */}
                  <div className="min-w-0">
                    <p
                      className={`truncate text-sm font-medium ${
                        task.status === "CANCELLED"
                          ? "text-muted-foreground line-through"
                          : task.status === "DONE"
                            ? "text-muted-foreground"
                            : "text-foreground"
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      {/* Status badge */}
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${statusCfg.color}`}
                      >
                        <span
                          className={`size-1.5 rounded-full ${statusCfg.dotBg}`}
                        />
                        {statusCfg.label}
                      </span>

                      {/* Priority badge */}
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${priorityCfg.color}`}
                      >
                        {priorityCfg.label}
                      </span>

                      {/* Assignee */}
                      {assignee && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <span className="flex size-4 items-center justify-center rounded-full bg-muted text-[9px] font-medium text-muted-foreground">
                            {getInitials(assignee.name)}
                          </span>
                          {assignee.name}
                          {assignee.id === currentUserId && " (you)"}
                        </span>
                      )}

                      {/* Due date */}
                      {task.dueDate && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Calendar className="size-3" />
                          {new Date(task.dueDate).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );

              return (
                <div
                  key={task.id}
                  className="group flex w-full items-center rounded-lg px-3 py-2.5 ring-1 ring-foreground/5 transition-shadow duration-200 hover:ring-foreground/10 text-left"
                >
                  {canEdit ? (
                    <button
                      type="button"
                      onClick={() => setSelectedTask(task)}
                      className="flex min-w-0 flex-1 items-center cursor-pointer"
                    >
                      {rowContent}
                    </button>
                  ) : (
                    <div className="flex min-w-0 flex-1 items-center">
                      {rowContent}
                    </div>
                  )}

                  {isOwner && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTaskId(task.id);
                      }}
                      className="ml-2 flex size-8 shrink-0 items-center justify-center rounded-lg text-destructive/50 opacity-40 transition-all hover:bg-destructive/10 hover:text-destructive hover:opacity-100 group-hover:opacity-100 cursor-pointer"
                      title="Delete task"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>                );
              })}
            </div>

            {/* ── Pagination footer ── */}
            {totalPages > 1 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                <p className="text-xs text-muted-foreground tabular-nums">
                  {totalTaskCount === 0
                    ? "No tasks"
                    : `Showing ${rangeStart}–${rangeEnd} of ${totalTaskCount}`}
                </p>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={!hasPrevPage || isFetching}
                    className="h-8 cursor-pointer"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="size-3" />
                    Previous
                  </Button>
                  <span className="px-2 text-xs text-muted-foreground tabular-nums">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={!hasNextPage || isFetching}
                    className="h-8 cursor-pointer"
                    aria-label="Next page"
                  >
                    Next
                    <ChevronRight className="size-3" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
      </Card>

      {/* ── Edit task dialog ── */}
      {selectedTask && currentUserId && (
        <EditTaskDialog
          task={selectedTask}
          open={true}
          onOpenChange={(open) => {
            if (!open) setSelectedTask(null);
          }}
          workspaceId={workspaceId}
          projectId={projectId}
          currentUserId={currentUserId}
          isOwner={isOwner}
        />
      )}

      {/* ── Delete task confirmation dialog ── */}
      <AlertDialog
        open={!!deleteTaskId}
        onOpenChange={(open) => {
          if (!open) setDeleteTaskId(null);
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete task</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this task? This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={() => {
                if (deleteTaskId) {
                  handleDelete(deleteTaskId);
                }
              }}
              className="cursor-pointer"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Deleting…
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
