/**
 * @module http/openapi/types
 * @description OpenAPI 3.1 type definitions used by the generator.
 * Covers the subset of the spec needed to describe TesseraKit CRUD APIs.
 */

// ---------------------------------------------------------------------------
// Schema object (JSON Schema subset)
// ---------------------------------------------------------------------------

export type OpenApiSchemaObject = Record<string, unknown>;

// ---------------------------------------------------------------------------
// Parameter
// ---------------------------------------------------------------------------

export interface OpenApiParameter {
  readonly name: string;
  readonly in: "path" | "query" | "header" | "cookie";
  readonly required?: boolean;
  readonly description?: string;
  readonly schema: OpenApiSchemaObject;
}

// ---------------------------------------------------------------------------
// Request body
// ---------------------------------------------------------------------------

export interface OpenApiRequestBody {
  readonly required?: boolean;
  readonly content: {
    readonly "application/json": { readonly schema: OpenApiSchemaObject };
  };
}

// ---------------------------------------------------------------------------
// Response
// ---------------------------------------------------------------------------

export interface OpenApiResponse {
  readonly description: string;
  readonly content?: {
    readonly "application/json": { readonly schema: OpenApiSchemaObject };
  };
}

// ---------------------------------------------------------------------------
// Operation
// ---------------------------------------------------------------------------

export interface OpenApiOperation {
  readonly operationId?: string;
  readonly summary?: string;
  readonly tags?: string[];
  readonly parameters?: OpenApiParameter[];
  readonly requestBody?: OpenApiRequestBody;
  readonly responses: Record<string, OpenApiResponse>;
}

// ---------------------------------------------------------------------------
// Path item
// ---------------------------------------------------------------------------

export type OpenApiPathItem = {
  readonly get?: OpenApiOperation;
  readonly post?: OpenApiOperation;
  readonly patch?: OpenApiOperation;
  readonly delete?: OpenApiOperation;
};

// ---------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------

export interface OpenApiComponents {
  readonly schemas?: Record<string, OpenApiSchemaObject>;
  readonly securitySchemes?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Info
// ---------------------------------------------------------------------------

export interface OpenApiInfo {
  readonly title: string;
  readonly version: string;
  readonly description?: string;
}

// ---------------------------------------------------------------------------
// Root document
// ---------------------------------------------------------------------------

export interface OpenApiDocument {
  readonly openapi: "3.1.0";
  readonly info: OpenApiInfo;
  readonly paths: Record<string, OpenApiPathItem>;
  readonly components?: OpenApiComponents;
}

// ---------------------------------------------------------------------------
// Generator options
// ---------------------------------------------------------------------------

export interface OpenApiEntitySpec {
  /** URL path prefix, e.g. "/persons" */
  readonly path: string;
  /** Entity name used for operationId prefixes, tags, and schema names */
  readonly name: string;
  /** Pre-generated JSON Schema objects for each operation */
  readonly schemas: {
    readonly entity: OpenApiSchemaObject;
    readonly createInput: OpenApiSchemaObject;
    readonly updateData: OpenApiSchemaObject;
    readonly findManyInput: OpenApiSchemaObject;
    readonly paginatedResponse: OpenApiSchemaObject;
  };
}

export interface GenerateOpenApiSpecOptions {
  readonly info: OpenApiInfo;
  /** Optional Bearer security scheme — adds `securitySchemes` + `security` to each op */
  readonly bearerAuth?: boolean;
  readonly entities: OpenApiEntitySpec[];
}
