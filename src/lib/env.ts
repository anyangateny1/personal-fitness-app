import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().trim().min(1).default("Gym Tracker"),
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_AWS_REGION: z.string().trim().min(1).default("ap-southeast-2"),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

/**
 * Parses and validates public runtime environment variables.
 * Throws a descriptive error if any configured variable is invalid.
 */
export function parsePublicEnv(raw: Record<string, string | undefined>): PublicEnv {
  const result = publicEnvSchema.safeParse(raw);

  if (!result.success) {
    const formattedIssues = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");

    throw new Error(`Invalid environment variables: ${formattedIssues}`);
  }

  return result.data;
}

export const env: PublicEnv = parsePublicEnv({
  NEXT_PUBLIC_APP_NAME: process.env["NEXT_PUBLIC_APP_NAME"],
  NEXT_PUBLIC_APP_URL: process.env["NEXT_PUBLIC_APP_URL"],
  NEXT_PUBLIC_AWS_REGION: process.env["NEXT_PUBLIC_AWS_REGION"],
});
