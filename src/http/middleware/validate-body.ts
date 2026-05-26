/**
 * @module http/middleware/validate-body
 * @description Hono middleware that validates the JSON request body against an
 * Effect Schema, short-circuiting with HTTP 400 on failure.
 *
 * The decoded (typed) value is stored in a Hono context variable keyed by the
 * schema's identifier annotation (or a caller-supplied key), so downstream
 * handlers can access it without re-parsing.
 *
 * @example
 * ```ts
 * import { validateBody } from "@tesserakit/server/http";
 * import { PersonCrud } from "./person.schema";
 *
 * app.post("/persons", validateBody(PersonCrud.CreateInput, "createInput"), (c) => {
 *   const input = c.var.createInput;
 *   // input is fully typed as PersonCreateInput
 * });
 * ```
 */

import type { MiddlewareHandler } from "hono";
import { Schema as S } from "effect";
import { HttpBadRequestError } from "../../errors/http";
import { sendHttpError } from "../../errors/mapper";

/**
 * Validates the JSON request body against `schema`.
 *
 * @param schema - Any Effect Schema to decode the body against
 * @param contextKey - Hono context variable key to store the decoded value under
 */
export const validateBody = <A>(
  schema: S.Schema<A>,
  contextKey: string,
): MiddlewareHandler => {
  const decode = S.decodeUnknown(schema);

  return async (c, next) => {
    let raw: unknown;

    try {
      raw = await c.req.json();
    } catch {
      return sendHttpError(
        c,
        new HttpBadRequestError({ message: "Request body must be valid JSON" }),
      );
    }

    const result = await decode(raw).pipe((effect) =>
      import("effect").then(({ Effect }) =>
        Effect.runPromiseExit(effect as never),
      ),
    );

    // Effect.Exit is either Success or Failure
    if (result._tag === "Failure") {
      return sendHttpError(
        c,
        new HttpBadRequestError({
          message: "Request body validation failed",
          issues: extractIssues(result.cause),
        }),
      );
    }

    c.set(contextKey, result.value);
    await next();
  };
};

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

const extractIssues = (
  cause: unknown,
): Array<{ field: string; message: string }> => {
  try {
    const causeStr = JSON.stringify(cause);
    const parsed = JSON.parse(causeStr) as {
      error?: { errors?: Array<{ path?: unknown[]; message?: string }> };
    };
    return (parsed?.error?.errors ?? []).map((e) => ({
      field: Array.isArray(e.path) ? e.path.join(".") : "_root",
      message: e.message ?? "Invalid value",
    }));
  } catch {
    return [];
  }
};
