import { z } from "zod";

const envSchema = z.object({
  VITE_API_URL: z
    .string()
    .min(1, "VITE_API_URL is required")
    .refine(
      (val) => val.startsWith("/") || URL.canParse(val),
      "VITE_API_URL must be a valid URL (e.g. https://api.example.com/api/v1) or a relative path (e.g. /api/v1)",
    ),
});

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((i) => `  • ${i.path.join(".")}: ${i.message}`)
    .join("\n");

  throw new Error(
    `Environment validation failed:\n${issues}\n\n` +
      "Create a .env file in the project root with the required variables.",
  );
}

export const env = parsed.data;
