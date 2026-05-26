/**
 * @module http
 * @description REST/JSON HTTP layer for @tesserakit/server.
 *
 * @example
 * ```ts
 * import { createCrudRouter, validateBody, generateOpenApiSpec } from "@tesserakit/server/http";
 * ```
 */

export { validateBody } from "./middleware/validate-body";
export { validateQuery } from "./middleware/validate-query";

export { createCrudRouter } from "./router/crud-router";
export type { CrudService, CrudRouterOptions } from "./router/crud-router";

export { generateOpenApiSpec, schemaToJsonSchema } from "./openapi/generator";
export type {
  OpenApiDocument,
  OpenApiInfo,
  OpenApiEntitySpec,
  GenerateOpenApiSpecOptions,
  OpenApiSchemaObject,
} from "./openapi/types";
