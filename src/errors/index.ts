/**
 * @module errors
 * @description HTTP-layer error types and domain error mapper for @tesserakit/server.
 *
 * @example
 * ```ts
 * import { mapDomainError, sendHttpError, HttpNotFoundError } from "@tesserakit/server/errors";
 * ```
 */

export {
  HttpBadRequestError,
  HttpUnauthorizedError,
  HttpForbiddenError,
  HttpNotFoundError,
  HttpConflictError,
  HttpUnprocessableError,
  HttpInternalError,
} from "./http";

export { type HttpError, HTTP_STATUS } from "./types";

export { mapDomainError, sendHttpError } from "./mapper";
