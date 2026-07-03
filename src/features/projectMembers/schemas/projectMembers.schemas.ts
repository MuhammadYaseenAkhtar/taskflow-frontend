import { z } from "zod";

/**
 * Project member response schema.
 *
 * Validates the shape returned by
 * GET /workspaces/{workspaceId}/projects/{projectId}/members.
 *
 * This is a *response* schema — it mirrors the backend contract
 * without transforming values or applying form-level constraints.
 */
export const projectMemberSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  avatarUrl: z.string().nullable(),
});

/** TypeScript type inferred from the project member schema. */
export type ProjectMemberItem = z.infer<typeof projectMemberSchema>;
