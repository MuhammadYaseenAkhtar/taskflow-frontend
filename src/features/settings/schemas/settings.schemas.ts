import { z } from "zod";

/**
 * Profile update validation schema.
 *
 * Name and email are required — the form pre-fills them from the
 * current user profile, so empty values should be caught by validation.
 * Name: 2-100 characters, letters/spaces/hyphens only.
 * Email: valid email.
 */
export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters")
    .regex(/^[\p{L}\s\-'.]+$/u, "Name can only contain letters, spaces, hyphens, apostrophes, and periods"),
  email: z
    .string()
    .email("Please enter a valid email address")
    .trim()
    .toLowerCase(),
});

export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>;
