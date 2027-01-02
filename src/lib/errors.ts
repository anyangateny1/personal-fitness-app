/**
 * Error thrown by stubbed functions prior to Red/Green TDD implementation.
 */
export class NotImplementedError extends Error {
  /**
   * Creates a NotImplementedError for an unimplemented stub.
   *
   * @param symbolName Name of the stubbed function or method.
   */
  constructor(symbolName: string) {
    super(`${symbolName} is not implemented yet.`);
    this.name = "NotImplementedError";
  }
}

export type AuthErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "INVALID_CREDENTIALS"
  | "OAUTH_FAILED"
  | "LOCAL_AUTH_DISABLED"
  | "CONFIG_ERROR"
  | "UNKNOWN";

/**
 * Structured error raised by the authentication module.
 */
export class AuthError extends Error {
  readonly code: AuthErrorCode;
  readonly status: number;

  /**
   * Creates a structured AuthError.
   *
   * @param code Machine-readable authentication error code.
   * @param message Human-readable error message in Australian English.
   * @param status HTTP status code associated with the failure.
   */
  constructor(code: AuthErrorCode, message: string, status = 401) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.status = status;
  }
}

export type DataClientErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION_ERROR"
  | "NETWORK_ERROR"
  | "UNKNOWN";

export interface DataClientErrorOptions {
  status?: number | undefined;
  requestId?: string | undefined;
  cause?: unknown;
}

/**
 * Structured error raised by the thin PostgREST Data Client at the API boundary.
 */
export class DataClientError extends Error {
  readonly code: DataClientErrorCode;
  readonly status?: number | undefined;
  readonly requestId?: string | undefined;

  /**
   * Creates a structured DataClientError.
   *
   * @param code Machine-readable data client error code.
   * @param message Human-readable error message in Australian English.
   * @param options Optional HTTP status, backend request ID, and original cause.
   */
  constructor(code: DataClientErrorCode, message: string, options: DataClientErrorOptions = {}) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = "DataClientError";
    this.code = code;
    this.status = options.status;
    this.requestId = options.requestId;
  }
}
