import { z } from "zod";

/**
 * Invite email validation schema.
 *
 * Validates:
 * - email: must be a valid email, trimmed and lowercased
 */
export const sendInviteSchema = z.object({
  email: z
    .email({ error: "Please enter a valid email address" })
    .min(1, "Email is required")
    .trim()
    .toLowerCase(),
});

/** Form data type inferred from the send invite schema. */
export type SendInviteFormData = z.infer<typeof sendInviteSchema>;
