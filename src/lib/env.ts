import { z } from "zod";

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

const optionalAllowedEmailSchema = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value;
  }

  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed.toLowerCase();
}, z.email().optional());

const serverEnvSchema = z.object({
  AMPLIFY_BACKEND_URL: z.url().default("http://localhost:3001"),
  AMPLIFY_BACKEND_PUBLISHABLE_KEY: z.string().trim().min(1).default("hpk_v1.local"),
  AUTH_ALLOWED_EMAIL: optionalAllowedEmailSchema,
  ENABLE_LOCAL_TEST_AUTH: z
    .string()
    .optional()
    .transform((value) => value === "true"),
});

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
  const result = serverEnvSchema.safeParse(raw);

  if (!result.success) {
    const formattedIssues = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");

    throw new Error(`Invalid server environment variables: ${formattedIssues}`);
  }

  return {
    AMPLIFY_BACKEND_URL: result.data.AMPLIFY_BACKEND_URL,
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: result.data.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
    AUTH_ALLOWED_EMAIL: result.data.AUTH_ALLOWED_EMAIL,
    ENABLE_LOCAL_TEST_AUTH: result.data.ENABLE_LOCAL_TEST_AUTH,
  };
}

/**
 * Reads and validates server environment variables from `process.env`.
 */
export function getServerEnv(): ServerEnv {
  return parseServerEnv({
    AMPLIFY_BACKEND_URL: process.env["AMPLIFY_BACKEND_URL"],
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env["AMPLIFY_BACKEND_PUBLISHABLE_KEY"],
    AUTH_ALLOWED_EMAIL: process.env["AUTH_ALLOWED_EMAIL"],
    ENABLE_LOCAL_TEST_AUTH: process.env["ENABLE_LOCAL_TEST_AUTH"],
  });
}

/**
 * Returns true only when the supplied URL points to a loopback host (`localhost`, `127.0.0.1`,
 * `::1`, or `*.localhost`).
 */
export function isLoopbackUrl(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return false;
  }

  const hostname = parsed.hostname.toLowerCase();

  if (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]" ||
    hostname === "::1"
  ) {
    return true;
  }

  if (
    hostname.endsWith(".localhost") &&
    hostname.length > ".localhost".length &&
    !hostname.startsWith(".") &&
    !hostname.includes("..")
  ) {
    return true;
  }

  return false;
}

/**
 * Returns true only when local test authentication is explicitly enabled AND both the backend URL
 * and optional application URL point to loopback hosts.
 */
export function isLocalTestAuthEnabled(serverEnv: ServerEnv, appUrl?: string): boolean {
  if (serverEnv.ENABLE_LOCAL_TEST_AUTH !== true) {
    return false;
  }

  if (!isLoopbackUrl(serverEnv.AMPLIFY_BACKEND_URL)) {
    return false;
  }

  if (appUrl !== undefined && !isLoopbackUrl(appUrl)) {
    return false;
  }

  return true;
}

export const env: PublicEnv = parsePublicEnv({
  NEXT_PUBLIC_APP_NAME: process.env["NEXT_PUBLIC_APP_NAME"],
  NEXT_PUBLIC_APP_URL: process.env["NEXT_PUBLIC_APP_URL"],
  NEXT_PUBLIC_AWS_REGION: process.env["NEXT_PUBLIC_AWS_REGION"],
});
