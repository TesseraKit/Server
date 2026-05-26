/**
 * @module @tesserakit/server
 * @description Transport layer for TesseraKit — Effect RPC, REST/JSON (Hono),
 * auth middleware, and OpenAPI generation.
 *
 * Sub-path imports are preferred for tree-shaking:
 * ```ts
 * import { mapDomainError, sendHttpError }               from "@tesserakit/server/errors";
 * import { withJwt, Actor }                              from "@tesserakit/server/auth";
 * import { createCrudRouter, generateOpenApiSpec }       from "@tesserakit/server/http";
 * import { createCrudProcedures, buildRpcHandler }       from "@tesserakit/server/rpc";
 * ```
 *
 * This barrel re-exports the full public API for convenience when
 * bundle size is not a concern.
 */

export * from "./errors";
export * from "./auth";
export * from "./http";
export * from "./rpc";
export * from "./service";
export * from "./app";
