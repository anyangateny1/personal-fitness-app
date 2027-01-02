import {
  createClient,
  type BackendClient,
  type BackendClientOptions,
} from "@aws-amplifygen3/backend-client-js";
import type { z } from "zod";
import { DataClientError, type DataClientErrorCode } from "@/lib/errors";
import type { Database } from "@/types/db.types";

export type TypedBackendClient = BackendClient<Database>;

export interface DataClientConfig {
  backendUrl: string;
  publishableKey: string;
  accessToken: string;
  fetch?: typeof fetch | undefined;
}

export interface PostgrestErrorLike {
  message: string;
  code?: string | undefined;
  details?: string | null | undefined;
  hint?: string | null | undefined;
  status?: number | undefined;
  requestId?: string | undefined;
}

export interface PostgrestResponseLike<T> {
  data: T | null;
  error: PostgrestErrorLike | null;
}

const NETWORK_ERROR_PATTERN =
  /network|failed to fetch|fetch failed|econnrefused|enotfound|etimedout|offline|connection/i;

function resolvePostgrestErrorCode(error: PostgrestErrorLike): DataClientErrorCode {
  const { status, code, message } = error;

  if (status === 0) {
    return "NETWORK_ERROR";
  }

  if (status === 401 || code === "PGRST301" || code === "invalid_credential") {
    return "UNAUTHENTICATED";
  }

  if (status === 403 || code === "42501") {
    return "FORBIDDEN";
  }

  if (status === 404 || code === "PGRST116") {
    return "NOT_FOUND";
  }

  if (status === 409 || code === "23505") {
    return "CONFLICT";
  }

  if (
    status === 400 ||
    status === 422 ||
    code === "23514" ||
    code === "23502" ||
    (code !== undefined && code.startsWith("22"))
  ) {
    return "VALIDATION_ERROR";
  }

  if (code === "NETWORK_ERROR" || NETWORK_ERROR_PATTERN.test(message)) {
    return "NETWORK_ERROR";
  }

  return "UNKNOWN";
}

/**
 * Creates a typed Amplify Gen 3 PostgREST client authenticated with the active user's JWT so all
 * queries execute under the `authenticated` PostgreSQL role subject to Row-Level Security.
 */
export function createDataClient(config: DataClientConfig): TypedBackendClient {
  const options: BackendClientOptions<"public"> = {
    webTokenProvider: () => config.accessToken,
  };

  if (config.fetch !== undefined) {
    options.global = { fetch: config.fetch };
  }

  return createClient<Database>(config.backendUrl, config.publishableKey, options);
}

/**
 * Validates raw data returned from the Data API against a Zod schema at the boundary.
 * Throws a `DataClientError` with code `"VALIDATION_ERROR"` when validation fails.
 */
export function parseBoundaryData<T>(schema: z.ZodType<T>, rawData: unknown, context: string): T {
  const result = schema.safeParse(rawData);

  if (!result.success) {
    const formattedIssues = result.error.issues
      .map((issue) => `${issue.path.join(".") || "value"}: ${issue.message}`)
      .join("; ");

    throw new DataClientError(
      "VALIDATION_ERROR",
      `Invalid data received for ${context}: ${formattedIssues}`,
      { cause: result.error },
    );
  }

  return result.data;
}

/**
 * Normalises a PostgREST, HTTP, or network error into a structured `DataClientError`.
 */
export function mapPostgrestError(error: PostgrestErrorLike, context: string): DataClientError {
  const code = resolvePostgrestErrorCode(error);
  const detail = error.message.trim() || "Unexpected data API error.";

  return new DataClientError(code, `${context}: ${detail}`, {
    status: error.status,
    requestId: error.requestId,
    cause: error,
  });
}

/**
 * Executes a PostgREST query, maps any API error into `DataClientError`, and validates the
 * non-null payload against the supplied Zod schema.
 */
export async function executeValidatedQuery<T>(
  operation: PromiseLike<PostgrestResponseLike<unknown>>,
  schema: z.ZodType<T>,
  context: string,
): Promise<T> {
  const response = await operation;

  if (response.error !== null) {
    throw mapPostgrestError(response.error, context);
  }

  if (response.data === null) {
    throw new DataClientError(
      "VALIDATION_ERROR",
      `Invalid data received for ${context}: expected a non-null payload.`,
    );
  }

  return parseBoundaryData(schema, response.data, context);
}

/**
 * Executes a PostgREST query that may legitimately return `null` (such as `.maybeSingle()`),
 * mapping any API error into `DataClientError` and validating non-null payloads with Zod.
 */
export async function executeValidatedNullableQuery<T>(
  operation: PromiseLike<PostgrestResponseLike<unknown>>,
  schema: z.ZodType<T>,
  context: string,
): Promise<T | null> {
  const response = await operation;

  if (response.error !== null) {
    throw mapPostgrestError(response.error, context);
  }

  if (response.data === null) {
    return null;
  }

  return parseBoundaryData(schema, response.data, context);
}
