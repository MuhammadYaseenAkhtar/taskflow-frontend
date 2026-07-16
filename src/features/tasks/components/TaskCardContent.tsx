import { Calendar, User } from "lucide-react";
import { getInitials } from "@/lib/utils";
import type { TaskItem, TaskPriority } from "@/features/tasks/schemas/tasks.schemas";

// ── Priority config ──

const PRIORITY_CONFIG: Record<
  TaskPriority,
  { label: string; color: string; barColor: string }
> = {
  LOW: {
    label: "Low",
    color: "bg-muted text-muted-foreground",
    barColor: "bg-muted-foreground/30",
  },
  MEDIUM: {
    label: "Medium",
    color:
      "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    barColor: "bg-amber-500",
  },
  HIGH: {
    label: "High",
    color:
      "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    barColor: "bg-red-500",
  },
};

interface TaskCardContentProps {
  task: TaskItem;
  memberById: Map<string, { id: string; name: string }>;
  isOwner: boolean;
}

/**
 * Shared card body used by the draggable column cards and the drag overlay.
 *
 * Renders a priority color bar at the top, then the title, priority badge,
 * assignee avatar/name, and due date.
 */
export function TaskCardContent({ task, memberById }: TaskCardContentProps) {
  const priorityCfg = PRIORITY_CONFIG[task.priority];
  const assignee = task.assigneeId ? memberById.get(task.assigneeId) : null;

  return (
    <div className="p-3">
      {/* Priority bar at top */}
      <div
        className={`-mx-3 -mt-3 mb-3 h-1 rounded-t-xl ${priorityCfg.barColor}`}
      />

      {/* Title */}
      <p
        className={`text-sm font-medium leading-snug ${
          task.status === "CANCELLED"
            ? "text-muted-foreground line-through"
            : task.status === "DONE"
              ? "text-muted-foreground"
              : "text-foreground"
        }`}
      >
        {task.title}
      </p>

      {/* Priority badge */}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${priorityCfg.color}`}
        >
          {priorityCfg.label}
        </span>
      </div>

      {/* Footer: assignee + due date */}
      <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
        {assignee ? (
          <span className="flex items-center gap-1">
            <span className="flex size-4 items-center justify-center rounded-full bg-muted text-[9px] font-medium">
              {getInitials(assignee.name)}
            </span>
            {assignee.name}
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <User className="size-3" />
            Unassigned
          </span>
        )}

        {task.dueDate && (
          <span className="flex items-center gap-1">
            <Calendar className="size-3" />
            {new Date(task.dueDate).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })}
          </span>
        )}
      </div>
    </div>
  );
}
