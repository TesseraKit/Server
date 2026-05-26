/**
 * @module http/openapi/generator
 * @description Generates an OpenAPI 3.1 document from TesseraKit CrudSchemas.
 *
 * Uses Effect's built-in `JSONSchema.make()` to convert Effect Schemas to
 * JSON Schema — no Zod or third-party schema adapter required.
 *
 * @example
 * ```ts
 * import { generateOpenApiSpec, schemaToJsonSchema } from "@tesserakit/server/http";
 * import { PersonCrud } from "./person.schema";
 *
 * const spec = generateOpenApiSpec({
 *   info: { title: "My API", version: "1.0.0" },
 *   bearerAuth: true,
 *   entities: [
 *     {
 *       path: "/persons",
 *       name: "Person",
 *       schemas: {
 *         entity:            schemaToJsonSchema(PersonCrud.Entity),
 *         createInput:       schemaToJsonSchema(PersonCrud.CreateInput),
 *         updateData:        schemaToJsonSchema(PersonCrud.UpdateInput),
 *         findManyInput:     schemaToJsonSchema(PersonCrud.FindManyInput),
 *         paginatedResponse: schemaToJsonSchema(PersonCrud.PaginatedResponse),
 *       },
 *     },
 *   ],
 * });
 *
 * app.get("/openapi.json", (c) => c.json(spec));
 * ```
 */

import { JSONSchema, Schema as S } from "effect";
import type {
  OpenApiDocument,
  OpenApiOperation,
  OpenApiPathItem,
  OpenApiSchemaObject,
  GenerateOpenApiSpecOptions,
  OpenApiEntitySpec,
} from "./types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Converts any Effect Schema to a JSON Schema object.
 * Pass the result directly to the `schemas` object in `OpenApiEntitySpec`.
 */
export const schemaToJsonSchema = (schema: S.Schema.Any): OpenApiSchemaObject =>
  JSONSchema.make(schema) as OpenApiSchemaObject;

const bearerSecurityRequirement = [{ bearerAuth: [] }];

const idParameter = {
  name: "id",
  in: "path" as const,
  required: true,
  description: "Entity URN identifier",
  schema: { type: "string" as const },
};

// ---------------------------------------------------------------------------
// Per-entity path builders
// ---------------------------------------------------------------------------

const buildCollectionPaths = (
  spec: OpenApiEntitySpec,
  bearerAuth: boolean,
): OpenApiPathItem => {
  const security = bearerAuth ? bearerSecurityRequirement : undefined;
  const tag = spec.name;

  const findMany: OpenApiOperation = {
    operationId: `${spec.name}_findMany`,
    summary: `List ${tag}s`,
    tags: [tag],
    parameters: [
      {
        name: "filters",
        in: "query",
        required: false,
        description: "JSON-encoded array of FilterCondition",
        schema: { type: "string" },
      },
      {
        name: "pagination",
        in: "query",
        required: false,
        description: "JSON-encoded PaginationParams object",
        schema: { type: "string" },
      },
    ],
    ...(security ? { security } : {}),
    responses: {
      "200": {
        description: `Paginated list of ${tag}s`,
        content: {
          "application/json": { schema: spec.schemas.paginatedResponse },
        },
      },
      "400": { description: "Invalid query parameters" },
      "401": { description: "Unauthorized" },
    },
  };

  const create: OpenApiOperation = {
    operationId: `${spec.name}_create`,
    summary: `Create ${tag}`,
    tags: [tag],
    ...(security ? { security } : {}),
    requestBody: {
      required: true,
      content: {
        "application/json": { schema: spec.schemas.createInput },
      },
    },
    responses: {
      "201": {
        description: `${tag} created`,
        content: { "application/json": { schema: spec.schemas.entity } },
      },
      "400": { description: "Validation error" },
      "401": { description: "Unauthorized" },
      "409": { description: "Conflict" },
    },
  };

  return { get: findMany, post: create };
};

const buildItemPaths = (
  spec: OpenApiEntitySpec,
  bearerAuth: boolean,
): OpenApiPathItem => {
  const security = bearerAuth ? bearerSecurityRequirement : undefined;
  const tag = spec.name;

  const findById: OpenApiOperation = {
    operationId: `${spec.name}_findById`,
    summary: `Get ${tag} by ID`,
    tags: [tag],
    parameters: [idParameter],
    ...(security ? { security } : {}),
    responses: {
      "200": {
        description: `The ${tag}`,
        content: { "application/json": { schema: spec.schemas.entity } },
      },
      "401": { description: "Unauthorized" },
      "404": { description: "Not found" },
    },
  };

  const update: OpenApiOperation = {
    operationId: `${spec.name}_update`,
    summary: `Update ${tag}`,
    tags: [tag],
    parameters: [idParameter],
    ...(security ? { security } : {}),
    requestBody: {
      required: true,
      content: { "application/json": { schema: spec.schemas.updateData } },
    },
    responses: {
      "200": {
        description: `Updated ${tag}`,
        content: { "application/json": { schema: spec.schemas.entity } },
      },
      "400": { description: "Validation error" },
      "401": { description: "Unauthorized" },
      "404": { description: "Not found" },
    },
  };

  const del: OpenApiOperation = {
    operationId: `${spec.name}_delete`,
    summary: `Delete ${tag}`,
    tags: [tag],
    parameters: [idParameter],
    ...(security ? { security } : {}),
    responses: {
      "204": { description: "Deleted" },
      "401": { description: "Unauthorized" },
      "404": { description: "Not found" },
    },
  };

  return { get: findById, patch: update, delete: del };
};

// ---------------------------------------------------------------------------
// Public generator
// ---------------------------------------------------------------------------

/**
 * Generates a complete OpenAPI 3.1 document from a set of entity specs.
 */
export const generateOpenApiSpec = (
  options: GenerateOpenApiSpecOptions,
): OpenApiDocument => {
  const { info, entities, bearerAuth = false } = options;

  const paths: Record<string, OpenApiPathItem> = {};

  for (const spec of entities) {
    paths[spec.path] = buildCollectionPaths(spec, bearerAuth);
    paths[`${spec.path}/{id}`] = buildItemPaths(spec, bearerAuth);
  }

  const doc: OpenApiDocument = {
    openapi: "3.1.0",
    info,
    paths,
    ...(bearerAuth
      ? {
          components: {
            securitySchemes: {
              bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
              },
            },
          },
        }
      : {}),
  };

  return doc;
};
