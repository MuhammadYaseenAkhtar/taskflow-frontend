import { z } from "zod";

const envSchema = z.object({
  VITE_API_URL: z
    .string()
    .url("VITE_API_URL must be a valid URL (e.g. http://localhost:3000/api/v1)"),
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
