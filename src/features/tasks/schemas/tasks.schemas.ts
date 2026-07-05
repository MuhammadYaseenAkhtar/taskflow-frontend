import { z } from "zod";

/**
 * Task priority values as defined in the backend.
 */
export const taskPrioritySchema = z.enum(["LOW", "MEDIUM", "HIGH"]);

/**
 * Task status values as defined in the backend.
 */
export const taskStatusSchema = z.enum([
  "TODO",
  "IN_PROGRESS",
  "DONE",
  "CANCELLED",
]);

/**
 * Task response schema.
 *
 * Validates the shape returned by
 * GET /workspaces/{workspaceId}/projects/{projectId}/tasks.
 *
 * This is a *response* schema — it mirrors the backend contract
 * without transforming values or applying form-level constraints.
 */
export const taskSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  createdById: z.string(),
  assigneeId: z.string().nullable(),
  assignedById: z.string().nullable(),
  title: z.string(),
  description: z.string().nullable(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  dueDate: z.string().datetime().nullable(),
  completedAt: z.string().datetime().nullable(),
  cancelledAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

/** TypeScript type inferred from the task schema. */
export type TaskItem = z.infer<typeof taskSchema>;

/** Task priority type. */
export type TaskPriority = z.infer<typeof taskPrioritySchema>;

/** Task status type. */
export type TaskStatus = z.infer<typeof taskStatusSchema>;
