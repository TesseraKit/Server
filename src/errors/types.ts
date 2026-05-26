/**
 * @module errors/types
 * @description Error union types for @tesserakit/server.
 */

import type {
  HttpBadRequestError,
  HttpUnauthorizedError,
  HttpForbiddenError,
  HttpNotFoundError,
  HttpConflictError,
  HttpUnprocessableError,
  HttpInternalError,
} from "./http";

/**
 * Union of all HTTP-layer errors produced by @tesserakit/server.
 */
export type HttpError =
  | HttpBadRequestError
  | HttpUnauthorizedError
  | HttpForbiddenError
  | HttpNotFoundError
  | HttpConflictError
  | HttpUnprocessableError
  | HttpInternalError;

/**
 * HTTP status code associated with each error tag.
 */
export const HTTP_STATUS: Record<HttpError["_tag"], number> = {
  HttpBadRequestError: 400,
  HttpUnauthorizedError: 401,
  HttpForbiddenError: 403,
  HttpNotFoundError: 404,
  HttpConflictError: 409,
  HttpUnprocessableError: 422,
  HttpInternalError: 500,
};
