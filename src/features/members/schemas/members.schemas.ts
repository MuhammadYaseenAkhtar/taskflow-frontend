import { z } from "zod";

/**
 * Workspace member response schema.
 *
 * Validates the shape returned by
 * GET /workspaces/{workspaceId}/members.
 *
 * This is a *response* schema — it mirrors the backend contract
 * without transforming values or applying form-level constraints.
 */
export const memberSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  avatarUrl: z.string().nullable(),
  role: z.enum(["OWNER", "MEMBER"]),
});

/** TypeScript type inferred from the member schema. */
export type MemberItem = z.infer<typeof memberSchema>;
