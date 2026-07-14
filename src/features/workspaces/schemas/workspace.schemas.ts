import { z } from "zod";

/**
 * Workspace name validation schema.
 *
 * Validates:
 * - name: 2-100 characters, trimmed
 */
export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
});

/** Form data type inferred from the create workspace schema. */
export type CreateWorkspaceFormData = z.infer<typeof createWorkspaceSchema>;

/**
 * Workspace name update schema.
 *
 * Same validation as create — name must be 2-100 characters, trimmed.
 */
export const updateWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
});

/** Form data type inferred from the update workspace schema. */
export type UpdateWorkspaceFormData = z.infer<typeof updateWorkspaceSchema>;
