/**
 * @module errors/mapper
 * @description Maps @tesserakit/core domain errors to HTTP-layer errors,
 * and serialises HTTP errors into Hono JSON responses.
 */

import type { Context } from "hono";
import type {
  DomainError,
  EntityNotFoundError,
  EntityConflictError,
  EntityValidationError,
  RepositoryError,
  UnauthorizedError,
  ForbiddenError,
} from "@tesserakit/core/errors";
import {
  HttpNotFoundError,
  HttpConflictError,
  HttpUnprocessableError,
  HttpInternalError,
  HttpUnauthorizedError,
  HttpForbiddenError,
} from "./http";
import { type HttpError, HTTP_STATUS } from "./types";

// ---------------------------------------------------------------------------
// Per-error mappers (one function per domain error tag)
// ---------------------------------------------------------------------------

const mapNotFound = (e: EntityNotFoundError): HttpNotFoundError =>
  new HttpNotFoundError({
    message: e.message,
    entity: e.entity,
    id: e.id,
  });

const mapConflict = (e: EntityConflictError): HttpConflictError =>
  new HttpConflictError({
    message: e.message,
    field: e.field,
    value: e.value,
  });

const mapValidation = (e: EntityValidationError): HttpUnprocessableError =>
  new HttpUnprocessableError({
    message: e.message,
    field: e.field,
  });

const mapRepository = (e: RepositoryError): HttpInternalError =>
  new HttpInternalError({
    message: "An internal error occurred. Please try again later.",
    cause: e.cause,
  });

const mapUnauthorized = (e: UnauthorizedError): HttpUnauthorizedError =>
  new HttpUnauthorizedError({ message: e.message });

const mapForbidden = (e: ForbiddenError): HttpForbiddenError =>
  new HttpForbiddenError({
    message: e.message,
    action: e.action,
    entity: e.entity,
  });

// ---------------------------------------------------------------------------
// Public mapper
// ---------------------------------------------------------------------------

/**
 * Maps any @tesserakit/core `DomainError` to the corresponding HTTP-layer error.
 *
 * @example
 * ```ts
 * const httpError = mapDomainError(new EntityNotFoundError({ entity: "Person", id }));
 * // → HttpNotFoundError { status: 404, ... }
 * ```
 */
export const mapDomainError = (error: DomainError): HttpError => {
  switch (error._tag) {
    case "EntityNotFoundError":
      return mapNotFound(error);
    case "EntityConflictError":
      return mapConflict(error);
    case "EntityValidationError":
      return mapValidation(error);
    case "RepositoryError":
      return mapRepository(error);
    case "UnauthorizedError":
      return mapUnauthorized(error);
    case "ForbiddenError":
      return mapForbidden(error);
    default:
      return new HttpInternalError({
        message: "An unexpected error occurred.",
      });
  }
};

// ---------------------------------------------------------------------------
// Response serialiser
// ---------------------------------------------------------------------------

/**
 * RFC 9457–style JSON error body shape.
 */
interface ErrorResponseBody {
  readonly error: string;
  readonly message: string;
  readonly code?: string;
  readonly details?: unknown;
}

/**
 * Writes an `HttpError` into a Hono `Response` with the correct status code
 * and a consistent JSON body.
 *
 * @example
 * ```ts
 * app.onError((err, c) => {
 *   const httpError = mapDomainError(err as DomainError);
 *   return sendHttpError(c, httpError);
 * });
 * ```
 */
export const sendHttpError = (c: Context, error: HttpError): Response => {
  const status = HTTP_STATUS[error._tag];

  const body: ErrorResponseBody = {
    error: error._tag,
    message: error.message,
    ...(error.code !== undefined ? { code: error.code } : {}),
  };

  return c.json(body, status as Parameters<Context["json"]>[1]);
};
