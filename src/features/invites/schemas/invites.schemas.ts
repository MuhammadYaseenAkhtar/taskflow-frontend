import { z } from "zod";

/**
 * Invite email validation schema.
 *
 * Validates:
 * - email: must be a valid email, trimmed and lowercased
 */
export const sendInviteSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email({ message: "Please enter a valid email address" })
    .toLowerCase(),
});

/** Form data type inferred from the send invite schema. */
export type SendInviteFormData = z.infer<typeof sendInviteSchema>;
