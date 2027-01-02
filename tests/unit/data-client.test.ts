import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  executeValidatedNullableQuery,
  executeValidatedQuery,
  mapPostgrestError,
  parseBoundaryData,
  type PostgrestErrorLike,
  type PostgrestResponseLike,
} from "@/lib/data-client";
import { DataClientError } from "@/lib/errors";

const liftSummarySchema = z.object({
  id: z.string().min(1),
  weightKg: z.number().positive(),
});

describe("parseBoundaryData", () => {
  it("returns typed data when the raw payload satisfies the Zod schema", () => {
    const result = parseBoundaryData(
      liftSummarySchema,
      { id: "lift-1", weightKg: 100 },
      "fetch lift summary",
    );

    expect(result).toEqual({ id: "lift-1", weightKg: 100 });
  });

  it("throws a DataClientError with code VALIDATION_ERROR naming the context when schema validation fails", () => {
    let caught: unknown;
    try {
      parseBoundaryData(liftSummarySchema, { id: "", weightKg: -5 }, "fetch lift summary");
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(DataClientError);
    const dataError = caught as DataClientError;
    expect(dataError.code).toBe("VALIDATION_ERROR");
    expect(dataError.message).toContain("fetch lift summary");
  });
});

describe("mapPostgrestError", () => {
  it("maps HTTP 401 and authentication codes (PGRST301, invalid_credential) to UNAUTHENTICATED preserving status and requestId", () => {
    const cases: PostgrestErrorLike[] = [
      { message: "JWT expired", status: 401, requestId: "req-401" },
      { message: "Invalid JWT", code: "PGRST301", status: 401, requestId: "req-pgrst301" },
      { message: "Bad credential", code: "invalid_credential", requestId: "req-cred" },
    ];

    for (const rawError of cases) {
      const mapped = mapPostgrestError(rawError, "load user preferences");
      expect(mapped).toBeInstanceOf(DataClientError);
      expect(mapped.code).toBe("UNAUTHENTICATED");
      expect(mapped.status).toBe(rawError.status);
      expect(mapped.requestId).toBe(rawError.requestId);
      expect(mapped.message).toContain("load user preferences");
    }
  });

  it("maps HTTP 403 and PostgreSQL permission code 42501 to FORBIDDEN preserving status and requestId", () => {
    const cases: PostgrestErrorLike[] = [
      { message: "Forbidden", status: 403, requestId: "req-403" },
      {
        message: "new row violates row-level security policy",
        code: "42501",
        status: 403,
        requestId: "req-rls",
      },
    ];

    for (const rawError of cases) {
      const mapped = mapPostgrestError(rawError, "upsert user preferences");
      expect(mapped).toBeInstanceOf(DataClientError);
      expect(mapped.code).toBe("FORBIDDEN");
      expect(mapped.status).toBe(rawError.status);
      expect(mapped.requestId).toBe(rawError.requestId);
    }
  });

  it("maps HTTP 404 and PostgREST code PGRST116 to NOT_FOUND preserving status and requestId", () => {
    const cases: PostgrestErrorLike[] = [
      { message: "Not found", status: 404, requestId: "req-404" },
      {
        message: "JSON object requested, multiple (or no) rows returned",
        code: "PGRST116",
        status: 406,
        requestId: "req-116",
      },
    ];

    for (const rawError of cases) {
      const mapped = mapPostgrestError(rawError, "fetch single record");
      expect(mapped).toBeInstanceOf(DataClientError);
      expect(mapped.code).toBe("NOT_FOUND");
      expect(mapped.status).toBe(rawError.status);
      expect(mapped.requestId).toBe(rawError.requestId);
    }
  });

  it("maps HTTP 409 and PostgreSQL unique constraint code 23505 to CONFLICT preserving status and requestId", () => {
    const cases: PostgrestErrorLike[] = [
      { message: "Conflict", status: 409, requestId: "req-409" },
      {
        message: "duplicate key value violates unique constraint",
        code: "23505",
        status: 409,
        requestId: "req-23505",
      },
    ];

    for (const rawError of cases) {
      const mapped = mapPostgrestError(rawError, "create record");
      expect(mapped).toBeInstanceOf(DataClientError);
      expect(mapped.code).toBe("CONFLICT");
      expect(mapped.status).toBe(rawError.status);
      expect(mapped.requestId).toBe(rawError.requestId);
    }
  });

  it("maps HTTP 400/422 and PostgreSQL 22*, 23514, and 23502 codes to VALIDATION_ERROR preserving status and requestId", () => {
    const cases: PostgrestErrorLike[] = [
      { message: "Bad request", status: 400, requestId: "req-400" },
      { message: "Unprocessable entity", status: 422, requestId: "req-422" },
      { message: "invalid input syntax", code: "22P02", status: 400, requestId: "req-22p02" },
      { message: "check constraint failed", code: "23514", status: 400, requestId: "req-23514" },
      { message: "not-null constraint failed", code: "23502", status: 400, requestId: "req-23502" },
    ];

    for (const rawError of cases) {
      const mapped = mapPostgrestError(rawError, "save user preferences");
      expect(mapped).toBeInstanceOf(DataClientError);
      expect(mapped.code).toBe("VALIDATION_ERROR");
      expect(mapped.status).toBe(rawError.status);
      expect(mapped.requestId).toBe(rawError.requestId);
    }
  });

  it("maps status 0 and network failure errors to NETWORK_ERROR", () => {
    const statusZero = mapPostgrestError(
      { message: "Failed to fetch", status: 0, requestId: "req-net-0" },
      "query preferences",
    );
    expect(statusZero).toBeInstanceOf(DataClientError);
    expect(statusZero.code).toBe("NETWORK_ERROR");
    expect(statusZero.status).toBe(0);
    expect(statusZero.requestId).toBe("req-net-0");

    const fetchError = mapPostgrestError(
      { message: "NetworkError when attempting to fetch resource" },
      "query preferences",
    );
    expect(fetchError).toBeInstanceOf(DataClientError);
    expect(fetchError.code).toBe("NETWORK_ERROR");
  });

  it("maps unrecognised backend errors to UNKNOWN preserving status and requestId", () => {
    const mapped = mapPostgrestError(
      { message: "Internal server error", code: "XX000", status: 500, requestId: "req-500" },
      "query preferences",
    );

    expect(mapped).toBeInstanceOf(DataClientError);
    expect(mapped.code).toBe("UNKNOWN");
    expect(mapped.status).toBe(500);
    expect(mapped.requestId).toBe("req-500");
    expect(mapped.message).toContain("query preferences");
  });
});

describe("executeValidatedQuery", () => {
  it("returns the Zod-validated payload when the PostgREST query succeeds with valid data", async () => {
    const operation: Promise<PostgrestResponseLike<unknown>> = Promise.resolve({
      data: { id: "lift-2", weightKg: 140 },
      error: null,
    });

    const result = await executeValidatedQuery(operation, liftSummarySchema, "load lift summary");
    expect(result).toEqual({ id: "lift-2", weightKg: 140 });
  });

  it("throws a mapped DataClientError when the PostgREST query returns an error", async () => {
    const operation: Promise<PostgrestResponseLike<unknown>> = Promise.resolve({
      data: null,
      error: { message: "RLS denied", code: "42501", status: 403, requestId: "req-rls-1" },
    });

    await expect(
      executeValidatedQuery(operation, liftSummarySchema, "load lift summary"),
    ).rejects.toMatchObject({
      name: "DataClientError",
      code: "FORBIDDEN",
      status: 403,
      requestId: "req-rls-1",
    });
  });

  it("throws DataClientError with code VALIDATION_ERROR when the query returns null or malformed data", async () => {
    const nullResult: Promise<PostgrestResponseLike<unknown>> = Promise.resolve({
      data: null,
      error: null,
    });

    await expect(
      executeValidatedQuery(nullResult, liftSummarySchema, "load required lift"),
    ).rejects.toMatchObject({
      name: "DataClientError",
      code: "VALIDATION_ERROR",
    });

    const malformedResult: Promise<PostgrestResponseLike<unknown>> = Promise.resolve({
      data: { id: "lift-3", weightKg: "not-a-number" },
      error: null,
    });

    await expect(
      executeValidatedQuery(malformedResult, liftSummarySchema, "load required lift"),
    ).rejects.toMatchObject({
      name: "DataClientError",
      code: "VALIDATION_ERROR",
    });
  });
});

describe("executeValidatedNullableQuery", () => {
  it("returns null when the PostgREST query succeeds with null data and no error", async () => {
    const operation: Promise<PostgrestResponseLike<unknown>> = Promise.resolve({
      data: null,
      error: null,
    });

    const result = await executeValidatedNullableQuery(
      operation,
      liftSummarySchema,
      "load optional lift",
    );
    expect(result).toBeNull();
  });

  it("returns the Zod-validated payload when the PostgREST query returns non-null valid data", async () => {
    const operation: Promise<PostgrestResponseLike<unknown>> = Promise.resolve({
      data: { id: "lift-4", weightKg: 82.5 },
      error: null,
    });

    const result = await executeValidatedNullableQuery(
      operation,
      liftSummarySchema,
      "load optional lift",
    );
    expect(result).toEqual({ id: "lift-4", weightKg: 82.5 });
  });

  it("throws a mapped DataClientError when the PostgREST query returns an error", async () => {
    const operation: Promise<PostgrestResponseLike<unknown>> = Promise.resolve({
      data: null,
      error: { message: "Token invalid", status: 401, requestId: "req-unauth-2" },
    });

    await expect(
      executeValidatedNullableQuery(operation, liftSummarySchema, "load optional lift"),
    ).rejects.toMatchObject({
      name: "DataClientError",
      code: "UNAUTHENTICATED",
      status: 401,
      requestId: "req-unauth-2",
    });
  });

  it("throws DataClientError with code VALIDATION_ERROR when non-null data fails Zod validation", async () => {
    const operation: Promise<PostgrestResponseLike<unknown>> = Promise.resolve({
      data: { id: "", weightKg: 0 },
      error: null,
    });

    await expect(
      executeValidatedNullableQuery(operation, liftSummarySchema, "load optional lift"),
    ).rejects.toMatchObject({
      name: "DataClientError",
      code: "VALIDATION_ERROR",
    });
  });
});
