import { z } from "zod";
import { NotImplementedError } from "@/lib/errors";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().trim().min(1).default("Gym Tracker"),
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_AWS_REGION: z.string().trim().min(1).default("ap-southeast-2"),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

export interface ServerEnv {
  AMPLIFY_BACKEND_URL: string;
  AMPLIFY_BACKEND_PUBLISHABLE_KEY: string;
  AUTH_ALLOWED_EMAIL: string | undefined;
  ENABLE_LOCAL_TEST_AUTH: boolean;
}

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

/**
 * Parses and validates server-only runtime environment variables.
 * Throws a descriptive error prefixed with "Invalid server environment variables:" when invalid.
 */
export function parseServerEnv(raw: Record<string, string | undefined>): ServerEnv {
  void raw;
  throw new NotImplementedError("parseServerEnv");
}

/**
 * Reads and validates server environment variables from `process.env`.
 */
export function getServerEnv(): ServerEnv {
  throw new NotImplementedError("getServerEnv");
}

/**
 * Returns true only when the supplied URL points to a loopback host (`localhost`, `127.0.0.1`,
 * `::1`, or `*.localhost`).
 */
export function isLoopbackUrl(rawUrl: string): boolean {
  void rawUrl;
  throw new NotImplementedError("isLoopbackUrl");
}

/**
 * Returns true only when local test authentication is explicitly enabled AND both the backend URL
 * and optional application URL point to loopback hosts.
 */
export function isLocalTestAuthEnabled(serverEnv: ServerEnv, appUrl?: string): boolean {
  void serverEnv;
  void appUrl;
  throw new NotImplementedError("isLocalTestAuthEnabled");
}

export const env: PublicEnv = parsePublicEnv({
  NEXT_PUBLIC_APP_NAME: process.env["NEXT_PUBLIC_APP_NAME"],
  NEXT_PUBLIC_APP_URL: process.env["NEXT_PUBLIC_APP_URL"],
  NEXT_PUBLIC_AWS_REGION: process.env["NEXT_PUBLIC_AWS_REGION"],
});
