import { useDraggable } from "@dnd-kit/core";
import type { TaskItem } from "@/features/tasks/schemas/tasks.schemas";
import { TaskCardContent } from "@/features/tasks/components/TaskCardContent";

interface DraggableTaskCardProps {
  task: TaskItem;
  memberById: Map<string, { id: string; name: string }>;
  isOwner: boolean;
  onTaskClick?: (taskId: string) => void;
}

/**
 * A single kanban card that can be dragged between columns.
 *
 * Uses @dnd-kit/core's `useDraggable` hook. The `id` is the
 * task's UUID so the drop handler can identify which task moved.
 *
 * Clicking the card (no drag movement) opens the edit dialog.
 * The PointerSensor's 5px activation constraint ensures clicks
 * are not consumed by the drag system.
 */
export function DraggableTaskCard({
  task,
  memberById,
  isOwner,
  onTaskClick,
}: DraggableTaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: task.id,
    });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      data-testid="kanban-task-card"
      style={style}
      {...listeners}
      {...attributes}
      onClick={(e) => {
        // Only fire click if not dragging (dnd-kit handles preventDefault for drags)
        if (!isDragging && onTaskClick) {
          e.stopPropagation();
          onTaskClick(task.id);
        }
      }}
      className={`touch-manipulation rounded-xl bg-card ring-1 ring-foreground/10 transition-shadow duration-200 hover:shadow-md hover:ring-foreground/20 active:cursor-grabbing ${
        isDragging
          ? "opacity-0"
          : "cursor-grab"
      }`}
    >
      <TaskCardContent task={task} memberById={memberById} isOwner={isOwner} />
    </div>
  );
}
