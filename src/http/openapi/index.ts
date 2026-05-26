/**
 * @module http/openapi
 * @description OpenAPI 3.1 spec generation for @tesserakit/server.
 */

export { generateOpenApiSpec, schemaToJsonSchema } from "./generator";

export type {
  OpenApiDocument,
  OpenApiInfo,
  OpenApiEntitySpec,
  GenerateOpenApiSpecOptions,
  OpenApiSchemaObject,
} from "./types";
