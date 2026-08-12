import { useDroppable } from "@dnd-kit/core";
import type { ReactNode } from "react";
import type { TaskItem, TaskStatus } from "@/features/tasks/schemas/tasks.schemas";
import { DraggableTaskCard } from "@/features/tasks/components/DraggableTaskCard";

export interface TaskColumnDroppableProps {
  id: TaskStatus;
  label: string;
  icon: ReactNode;
  color: string;
  tasks: TaskItem[];
  memberById: Map<string, { id: string; name: string }>;
  isOwner: boolean;
  onTaskClick?: (taskId: string) => void;
}

/**
 * A single kanban column (e.g. "Todo", "In Progress").
 *
 * Uses @dnd-kit/core's `useDroppable` hook so cards can be
 * dropped onto this column to change their status. The column's
 * droppable ID is its `TaskStatus` value.
 */
export function TaskColumn({
  id,
  label,
  icon,
  color,
  tasks,
  memberById,
  isOwner,
  onTaskClick,
}: TaskColumnDroppableProps) {
  const { setNodeRef, isOver } = useDroppable({
    id,
  });

  return (
    <div
      ref={setNodeRef}
      data-testid={`kanban-column-${id}`}
      className={`flex flex-col rounded-xl bg-muted/20 p-3 ring-1 ring-foreground/5 transition-colors duration-200 ${
        isOver ? "bg-muted/40 ring-primary/30" : ""
      }`}
    >
      {/* ── Column header ── */}
      <div className="mb-3 flex items-center justify-between">
        <div className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>
          {icon}
          <span>{label}</span>
        </div>
        <span className="text-muted-foreground text-xs tabular-nums">
          {tasks.length}
        </span>
      </div>

      {/* ── Cards ── */}
      <div className="flex flex-col gap-2 max-h-[calc(100vh-16rem)] overflow-y-auto">
        {tasks.length === 0 && (
          <div className="flex items-center justify-center rounded-lg border border-dashed border-muted-foreground/20 bg-muted/10 p-4 text-center">
            <p className="text-xs text-muted-foreground/60">
              Drop tasks here
            </p>
          </div>
        )}
        {tasks.map((task) => (
          <DraggableTaskCard
            key={task.id}
            task={task}
            memberById={memberById}
            isOwner={isOwner}
            onTaskClick={onTaskClick}
          />
        ))}
      </div>
    </div>
  );
}
