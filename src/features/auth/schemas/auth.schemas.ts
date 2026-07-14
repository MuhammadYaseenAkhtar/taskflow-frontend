import { z } from "zod";

/**
 * Regex that allows letters (including accented/unicode), spaces,
 * hyphens, apostrophes, and periods in names.
 */
const nameRegex = /^[\p{L}\s\-'.]+$/u;

/**
 * Registration form validation schema.
 *
 * Validates:
 * - name:     2-100 characters, letters/spaces/hyphens only
 * - email:    must be a valid email, trimmed and lowercased
 * - password: 8-72 characters (bcrypt max)
 * - confirmPassword: must match password
 */
export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name must be at most 100 characters")
      .regex(
        nameRegex,
        "Name can only contain letters, spaces, hyphens, apostrophes, and periods",
      ),
    email: z
      .string()
      .trim()
      .min(1, "Email is required")
      .email({ error: "Please enter a valid email address" })
      .toLowerCase(),
    password: z
      .string()
      .min(1, "Password is required")
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password must be at most 72 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

/**
 * Login form validation schema.
 *
 * Simpler than register — just email + password.
 * Backend bcrypt limit is 72 chars; 128 here for frontend flexibility.
 */
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email({ error: "Please enter a valid email address" })
    .toLowerCase(),
  password: z
    .string()
    .min(1, "Password is required")
    .max(128, "Password must be at most 128 characters"),
});

/** TypeScript type inferred from the schema for use in forms. */
export type RegisterFormData = z.infer<typeof registerSchema>;

/** TypeScript type for the login form. */
export type LoginFormData = z.infer<typeof loginSchema>;
