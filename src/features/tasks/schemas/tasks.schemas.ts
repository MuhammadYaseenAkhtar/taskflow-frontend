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

// ── Create task ──

/**
 * Create task form schema.
 *
 * Validates the input for
 * POST /workspaces/{workspaceId}/projects/{projectId}/tasks.
 *
 * Follows the same pattern as the backend createTaskSchema:
 * - title: required, 2–200 characters
 * - description: optional, 3–2000 characters when provided
 * - priority: optional (defaults to MEDIUM on the backend)
 * - assigneeId: optional UUID (empty string sent as null by the mutation)
 * - dueDate: optional ISO date string (empty string sent as null)
 */
export const createTaskSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .min(2, "Title must be at least 2 characters.")
    .max(200, "Title must be at most 200 characters."),
  description: z
    .string()
    .min(3, "Description must be at least 3 characters.")
    .max(2000, "Description must be at most 2000 characters.")
    .optional()
    .or(z.literal("")),
  priority: taskPrioritySchema.optional(),
  assigneeId: z.string().optional().or(z.literal("")),
  dueDate: z.string().optional().or(z.literal("")),
});

/** Payload type for creating a task (form data before cleaning). */
export type CreateTaskFormData = z.infer<typeof createTaskSchema>;

// ── Update task ──

/**
 * Update task form schema.
 *
 * Validates the input for
 * PATCH /workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}.
 *
 * Includes a `status` field (not present in create) and requires
 * both `priority` and `status` since they are always set in the
 * pre-filled form.
 */
export const updateTaskSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .min(2, "Title must be at least 2 characters.")
    .max(200, "Title must be at most 200 characters."),
  description: z
    .string()
    .min(3, "Description must be at least 3 characters.")
    .max(2000, "Description must be at most 2000 characters.")
    .optional()
    .or(z.literal("")),
  priority: taskPrioritySchema,
  status: taskStatusSchema,
  assigneeId: z.string().optional().or(z.literal("")),
  dueDate: z.string().optional().or(z.literal("")),
});

/** Payload type for updating a task (form data before cleaning). */
export type UpdateTaskFormData = z.infer<typeof updateTaskSchema>;
