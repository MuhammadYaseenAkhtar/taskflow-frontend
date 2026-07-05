import { useState, type ReactNode } from "react";
import {
  Calendar,
  CheckCircle2,
  Circle,
  ListTodo,
} from "lucide-react";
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
import { getTasks } from "@/features/tasks/api/tasks.api";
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
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);

  const { user } = useAuth();
  const currentUserId = user?.id;

  const {
    data: tasks,
    isLoading,
    isError,
    error,
  } = useQuery<TaskItem[]>({
    queryKey: ["tasks", workspaceId, projectId],
    queryFn: () => getTasks(workspaceId, projectId),
    enabled: !!workspaceId && !!projectId,
  });

  // Fetch project members so we can enrich assignee display.
  const { data: projectMembers } = useQuery({
    queryKey: ["projectMembers", workspaceId, projectId],
    queryFn: () => getProjectMembers(workspaceId, projectId),
    enabled: !!workspaceId && !!projectId,
  });

  const memberById = new Map(
    (projectMembers ?? []).map((m) => [m.id, m]),
  );

  const taskCount = tasks?.length ?? 0;

  // ── Heading row (shared by all states) ──
  const heading = (
    <div className="mb-6 flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <ListTodo className="size-4 text-muted-foreground" />
        Tasks
        {!isLoading && (
          <span className="text-muted-foreground text-xs font-normal tabular-nums">
            ({taskCount})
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

  // ── Empty state ──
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
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center">
              <ListTodo className="size-8 text-muted-foreground/50" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  No tasks yet
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  Tasks will appear here once they are created.
                </p>
              </div>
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
                {taskCount} {taskCount === 1 ? "task" : "tasks"} in this project
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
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

              return canEdit ? (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => setSelectedTask(task)}
                  className="group flex w-full items-center justify-between rounded-lg px-3 py-2.5 ring-1 ring-foreground/5 transition-shadow duration-200 hover:ring-foreground/10 cursor-pointer text-left"
                >
                  {rowContent}
                </button>
              ) : (
                <div
                  key={task.id}
                  className="group flex w-full items-center justify-between rounded-lg px-3 py-2.5 ring-1 ring-foreground/5 text-left"
                >
                  {rowContent}
                </div>
              );
            })}
          </div>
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
    </>
  );
}
