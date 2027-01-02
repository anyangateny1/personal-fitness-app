import type { BackendClient } from "@aws-amplifygen3/backend-client-js";
import type { z } from "zod";
import { DataClientError, NotImplementedError } from "@/lib/errors";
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

/**
 * Creates a typed Amplify Gen 3 PostgREST client authenticated with the active user's JWT so all
 * queries execute under the `authenticated` PostgreSQL role subject to Row-Level Security.
 */
export function createDataClient(config: DataClientConfig): TypedBackendClient {
  void config;
  throw new NotImplementedError("createDataClient");
}

/**
 * Validates raw data returned from the Data API against a Zod schema at the boundary.
 * Throws a `DataClientError` with code `"VALIDATION_ERROR"` when validation fails.
 */
export function parseBoundaryData<T>(schema: z.ZodType<T>, rawData: unknown, context: string): T {
  void schema;
  void rawData;
  void context;
  throw new NotImplementedError("parseBoundaryData");
}

/**
 * Normalises a PostgREST, HTTP, or network error into a structured `DataClientError`.
 */
export function mapPostgrestError(error: PostgrestErrorLike, context: string): DataClientError {
  void error;
  void context;
  throw new NotImplementedError("mapPostgrestError");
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
  void operation;
  void schema;
  void context;
  throw new NotImplementedError("executeValidatedQuery");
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
  void operation;
  void schema;
  void context;
  throw new NotImplementedError("executeValidatedNullableQuery");
}
