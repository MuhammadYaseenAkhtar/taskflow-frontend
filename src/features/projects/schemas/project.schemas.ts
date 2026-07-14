import { z } from "zod";

/**
 * Project creation validation schema.
 *
 * Validates:
 * - name: 2-100 characters, trimmed, required
 * - description: 3-200 characters, trimmed, optional
 */
export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  description: z
    .string()
    .trim()
    .min(3, "Description must be at least 3 characters")
    .max(200, "Description must be at most 200 characters")
    .optional()
    .or(z.literal("")),
});

/** Form data type inferred from the create project schema. */
export type CreateProjectFormData = z.infer<typeof createProjectSchema>;

/**
 * Project update validation schema.
 *
 * Same rules as create, but description uses `.optional()` without
 * `or(z.literal(""))` since an existing project may have `null`
 * description from the API, and the form sends the field value.
 */
export const updateProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  description: z
    .string()
    .trim()
    .min(3, "Description must be at least 3 characters")
    .max(200, "Description must be at most 200 characters")
    .optional()
    .or(z.literal("")),
});

/** Form data type inferred from the update project schema. */
export type UpdateProjectFormData = z.infer<typeof updateProjectSchema>;
