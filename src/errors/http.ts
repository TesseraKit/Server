/**
 * @module errors/http
 * @description HTTP-layer error types for @tesserakit/server.
 *
 * These are transport-level errors that wrap domain errors with HTTP-specific
 * context (status codes, RFC 9457-style JSON bodies). They are produced by
 * the error mapper and consumed by `sendHttpError`.
 */

import { Data } from "effect";

// ---------------------------------------------------------------------------
// Shared fields
// ---------------------------------------------------------------------------

interface HttpErrorFields {
  /** Human-readable message safe to expose to callers */
  readonly message: string;
  /** Optional machine-readable error code for client error handling */
  readonly code?: string;
}

// ---------------------------------------------------------------------------
// 400 Bad Request
// ---------------------------------------------------------------------------

/**
 * Raised when the request body or query params fail Effect Schema validation.
 * Maps to HTTP 400.
 */
export class HttpBadRequestError extends Data.TaggedError(
  "HttpBadRequestError",
)<
  HttpErrorFields & {
    /** Structured field-level validation issues */
    readonly issues?: ReadonlyArray<{ field: string; message: string }>;
  }
> {}

// ---------------------------------------------------------------------------
// 401 Unauthorized
// ---------------------------------------------------------------------------

/**
 * Raised when credentials are missing, expired, or invalid.
 * Maps to HTTP 401.
 */
export class HttpUnauthorizedError extends Data.TaggedError(
  "HttpUnauthorizedError",
)<HttpErrorFields> {}

// ---------------------------------------------------------------------------
// 403 Forbidden
// ---------------------------------------------------------------------------

/**
 * Raised when an authenticated actor lacks permission for the action.
 * Maps to HTTP 403.
 */
export class HttpForbiddenError extends Data.TaggedError("HttpForbiddenError")<
  HttpErrorFields & {
    readonly action?: string;
    readonly entity?: string;
  }
> {}

// ---------------------------------------------------------------------------
// 404 Not Found
// ---------------------------------------------------------------------------

/**
 * Raised when the requested entity does not exist.
 * Maps to HTTP 404.
 */
export class HttpNotFoundError extends Data.TaggedError("HttpNotFoundError")<
  HttpErrorFields & {
    readonly entity?: string;
    readonly id?: string;
  }
> {}

// ---------------------------------------------------------------------------
// 409 Conflict
// ---------------------------------------------------------------------------

/**
 * Raised when a create/update would violate a uniqueness constraint.
 * Maps to HTTP 409.
 */
export class HttpConflictError extends Data.TaggedError("HttpConflictError")<
  HttpErrorFields & {
    readonly field?: string;
    readonly value?: string;
  }
> {}

// ---------------------------------------------------------------------------
// 422 Unprocessable Entity
// ---------------------------------------------------------------------------

/**
 * Raised when business-rule validation fails (cross-field, temporal, etc.).
 * Maps to HTTP 422.
 */
export class HttpUnprocessableError extends Data.TaggedError(
  "HttpUnprocessableError",
)<
  HttpErrorFields & {
    readonly field?: string;
  }
> {}

// ---------------------------------------------------------------------------
// 500 Internal Server Error
// ---------------------------------------------------------------------------

/**
 * Raised for unexpected persistence or infrastructure failures.
 * Maps to HTTP 500. The `cause` is never serialised into the response.
 */
export class HttpInternalError extends Data.TaggedError("HttpInternalError")<
  HttpErrorFields & {
    readonly cause?: unknown;
  }
> {}
