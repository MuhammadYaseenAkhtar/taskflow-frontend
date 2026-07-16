import { useCallback, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  X,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-error";
import { getTasks, updateTask } from "@/features/tasks/api/tasks.api";
import { getProjectMembers } from "@/features/projectMembers/api/projectMembers.api";
import {
  type TaskItem,
  type TaskStatus,
} from "@/features/tasks/schemas/tasks.schemas";
import { TaskColumn } from "@/features/tasks/components/TaskColumn";
import { TaskCardContent } from "@/features/tasks/components/TaskCardContent";
import { EditTaskDialog } from "@/features/tasks/components/EditTaskDialog";
import { useAuth } from "@/features/auth/hooks/useAuth";

// ── Status config ──

const STATUSES: TaskStatus[] = ["TODO", "IN_PROGRESS", "DONE", "CANCELLED"];

const STATUS_CONFIG: Record<
  TaskStatus,
  { label: string; icon: React.ReactNode; color: string }
> = {
  TODO: {
    label: "Todo",
    icon: <Circle className="size-4" />,
    color: "bg-muted text-muted-foreground",
  },
  IN_PROGRESS: {
    label: "In Progress",
    icon: <Clock className="size-4" />,
    color:
      "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  },
  DONE: {
    label: "Done",
    icon: <CheckCircle2 className="size-4" />,
    color:
      "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  },
  CANCELLED: {
    label: "Cancelled",
    icon: <X className="size-4" />,
    color: "bg-muted text-muted-foreground",
  },
};

interface KanbanBoardProps {
  workspaceId: string;
  projectId: string;
  isOwner: boolean;
}

/**
 * Kanban board with four columns (TODO / IN_PROGRESS / DONE / CANCELLED)
 * that supports drag-and-drop to change task status.
 *
 * Fetches all tasks in the project (unfiltered) so the board shows
 * everything. Uses @dnd-kit/core for the drag-and-drop mechanics.
 */
export function KanbanBoard({
  workspaceId,
  projectId,
  isOwner,
}: KanbanBoardProps) {
  const queryClient = useQueryClient();
  const [activeTask, setActiveTask] = useState<TaskItem | null>(null);
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const { user } = useAuth();
  const currentUserId = user?.id;

  // ── Fetch all tasks for this project (high limit) ──

  const {
    data: tasksPage,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["tasks-kanban", workspaceId, projectId],
    queryFn: () => getTasks(workspaceId, projectId, { limit: 100 }),
  });

  // ── Fetch project members for assignee enrichment ──

  const { data: projectMembers } = useQuery({
    queryKey: ["projectMembers", workspaceId, projectId],
    queryFn: () => getProjectMembers(workspaceId, projectId),
  });

  const memberById = useMemo(
    () => new Map((projectMembers ?? []).map((m) => [m.id, m])),
    [projectMembers],
  );

  // ── Group tasks by status ──

  const tasksByStatus = useMemo(() => {
    const grouped: Record<TaskStatus, TaskItem[]> = {
      TODO: [],
      IN_PROGRESS: [],
      DONE: [],
      CANCELLED: [],
    };
    for (const task of tasksPage?.items ?? []) {
      grouped[task.status]?.push(task);
    }
    return grouped;
  }, [tasksPage?.items]);

  // ── Update task status mutation ──

  const { mutate: handleStatusChange } = useMutation({
    mutationFn: ({
      taskId,
      status,
    }: {
      taskId: string;
      status: TaskStatus;
    }) => updateTask(workspaceId, projectId, taskId, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["tasks-kanban", workspaceId, projectId],
      });
      // Also invalidate the list query so the table view stays in sync
      queryClient.invalidateQueries({
        queryKey: ["tasks", workspaceId, projectId],
      });
      // Invalidate the workspace dashboard query for chart accuracy
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceId, "dashboard"],
      });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        toast.error(err.message);
      } else {
        toast.error("Failed to update task status.");
      }
      // Refetch on error to undo any optimistic update
      queryClient.invalidateQueries({
        queryKey: ["tasks-kanban", workspaceId, projectId],
      });
    },
  });

  // ── DnD sensors ──

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
  );

  // ── Drag handlers ──

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const taskId = event.active.id as string;
      const task = tasksPage?.items?.find((t) => t.id === taskId) ?? null;
      setActiveTask(task);
    },
    [tasksPage?.items],
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveTask(null);

      const { active, over } = event;
      if (!over || !active) return;

      const taskId = active.id as string;
      const newStatus = over.id as TaskStatus;

      // Validate the target is a known status
      if (!STATUSES.includes(newStatus)) return;

      // Find the task's current status
      const task = tasksPage?.items?.find((t) => t.id === taskId);
      if (!task || task.status === newStatus) return;

      // Optimistic update: move the task in the cache
      queryClient.setQueryData(
        ["tasks-kanban", workspaceId, projectId],
        (old: typeof tasksPage) => {
          if (!old) return old;
          return {
            ...old,
            items: old.items.map((t) =>
              t.id === taskId ? { ...t, status: newStatus } : t,
            ),
          };
        },
      );

      // Fire the API call
      handleStatusChange({ taskId, status: newStatus });
    },
    [tasksPage, workspaceId, projectId, queryClient, handleStatusChange],
  );

  const handleDragCancel = useCallback(() => {
    setActiveTask(null);
  }, []);

  // ── Card click handler (opens edit dialog) ──

  const handleTaskClick = useCallback(
    (taskId: string) => {
      const task = tasksPage?.items?.find((t) => t.id === taskId) ?? null;
      setSelectedTask(task);
    },
    [tasksPage?.items],
  );

  // ── Loading / error states ──

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading board…
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center">
        <p className="text-sm text-destructive">
          {error instanceof ApiError
            ? error.message
            : "Failed to load board"}
        </p>
      </div>
    );
  }

  const totalTasks =
    tasksByStatus.TODO.length +
    tasksByStatus.IN_PROGRESS.length +
    tasksByStatus.DONE.length +
    tasksByStatus.CANCELLED.length;

  if (totalTasks === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-8 text-center">
        <Circle className="size-8 text-muted-foreground/50" />
        <div>
          <p className="text-sm font-medium text-foreground">
            No tasks yet
          </p>
          <p className="text-muted-foreground mt-0.5 text-xs">
            Tasks will appear here once they are created.
          </p>
        </div>
      </div>
    );
  }

  // ── Render ──

  return (
    <>
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        {/* Mobile: horizontal scroll / Desktop: grid */}
        <div className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-4">
          {STATUSES.map((status) => (
            <div key={status} className="min-w-[280px] snap-start sm:min-w-0">
              <TaskColumn
                id={status}
                label={STATUS_CONFIG[status].label}
                icon={STATUS_CONFIG[status].icon}
                color={STATUS_CONFIG[status].color}
                tasks={tasksByStatus[status]}
                memberById={memberById}
                isOwner={isOwner}
                onTaskClick={handleTaskClick}
              />
            </div>
          ))}
        </div>

        <DragOverlay>
          {activeTask ? (
            <div className="w-[260px] rounded-xl bg-card shadow-xl ring-1 ring-foreground/10">
              <TaskCardContent
                task={activeTask}
                memberById={memberById}
                isOwner={isOwner}
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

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
