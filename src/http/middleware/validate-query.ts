/**
 * @module http/middleware/validate-query
 * @description Hono middleware that validates URL query parameters against an
 * Effect Schema, short-circuiting with HTTP 400 on failure.
 *
 * @example
 * ```ts
 * import { validateQuery } from "@tesserakit/server/http";
 * import { PersonCrud } from "./person.schema";
 *
 * app.get("/persons", validateQuery(PersonCrud.FindManyInput, "query"), (c) => {
 *   const query = c.var.query; // typed as PersonFindManyInput
 * });
 * ```
 */

import type { MiddlewareHandler } from "hono";
import { Schema as S } from "effect";
import { Effect } from "effect";
import { HttpBadRequestError } from "../../errors/http";
import { sendHttpError } from "../../errors/mapper";

/**
 * Validates URL query parameters against `schema`.
 *
 * Query params are always strings; the schema should handle coercion
 * (e.g. `S.NumberFromString` for numeric params).
 *
 * @param schema - Effect Schema to decode the query object against
 * @param contextKey - Hono context variable key for the decoded value
 */
export const validateQuery = <A>(
  schema: S.Schema<A>,
  contextKey: string,
): MiddlewareHandler => {
  const decode = S.decodeUnknown(schema);

  return async (c, next) => {
    const raw = c.req.query();

    const result = await Effect.runPromiseExit(decode(raw) as never);

    if (result._tag === "Failure") {
      return sendHttpError(
        c,
        new HttpBadRequestError({
          message: "Query parameter validation failed",
        }),
      );
    }

    c.set(contextKey, result.value);
    await next();
  };
};
