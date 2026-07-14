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
    .min(1, "Name is required")
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters")
    .regex(/^[\p{L}\s\-'.]+$/u, "Name can only contain letters, spaces, hyphens, apostrophes, and periods"),
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Please enter a valid email address")
    .toLowerCase(),
});

export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>;

/**
 * Password update validation schema.
 *
 * Validates:
 * - oldPassword:   required
 * - newPassword:   8-72 characters (bcrypt max)
 * - confirmPassword: must match newPassword
 */
export const updatePasswordSchema = z
  .object({
    oldPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(1, "New password is required")
      .min(8, "New password must be at least 8 characters")
      .max(72, "New password must be at most 72 characters"),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type UpdatePasswordFormData = z.infer<typeof updatePasswordSchema>;
