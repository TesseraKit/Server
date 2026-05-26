import { describe, it, expect } from "vitest";
import {
  generateOpenApiSpec,
  schemaToJsonSchema,
} from "../src/http/openapi/generator";
import { createEntitySchema, createCrudSchemas } from "../../Core/src/schema";
import { Schema as S } from "effect";

const ProductSchema = createEntitySchema("Product", {
  name: S.String.pipe(S.minLength(1)),
  price: S.Number.pipe(S.positive()),
});

const ProductCrud = createCrudSchemas(ProductSchema, "Product");

const entitySchemas = {
  entity: schemaToJsonSchema(ProductCrud.Entity),
  createInput: schemaToJsonSchema(ProductCrud.CreateInput),
  updateData: schemaToJsonSchema(ProductCrud.UpdateInput),
  findManyInput: schemaToJsonSchema(ProductCrud.FindManyInput),
  paginatedResponse: schemaToJsonSchema(ProductCrud.PaginatedResponse),
};

describe("generateOpenApiSpec", () => {
  it("produces a valid OpenAPI 3.1 document structure", () => {
    const spec = generateOpenApiSpec({
      info: { title: "Test API", version: "1.0.0" },
      entities: [
        { path: "/products", name: "Product", schemas: entitySchemas },
      ],
    });

    expect(spec.openapi).toBe("3.1.0");
    expect(spec.info.title).toBe("Test API");
    expect(spec.info.version).toBe("1.0.0");
  });

  it("generates collection and item paths", () => {
    const spec = generateOpenApiSpec({
      info: { title: "Test API", version: "1.0.0" },
      entities: [
        { path: "/products", name: "Product", schemas: entitySchemas },
      ],
    });

    expect(spec.paths).toHaveProperty("/products");
    expect(spec.paths).toHaveProperty("/products/{id}");
  });

  it("collection path has GET and POST operations", () => {
    const spec = generateOpenApiSpec({
      info: { title: "Test API", version: "1.0.0" },
      entities: [
        { path: "/products", name: "Product", schemas: entitySchemas },
      ],
    });

    const collection = spec.paths["/products"];
    expect(collection?.get).toBeDefined();
    expect(collection?.post).toBeDefined();
    expect(collection?.get?.operationId).toBe("Product_findMany");
    expect(collection?.post?.operationId).toBe("Product_create");
  });

  it("item path has GET, PATCH, and DELETE operations", () => {
    const spec = generateOpenApiSpec({
      info: { title: "Test API", version: "1.0.0" },
      entities: [
        { path: "/products", name: "Product", schemas: entitySchemas },
      ],
    });

    const item = spec.paths["/products/{id}"];
    expect(item?.get).toBeDefined();
    expect(item?.patch).toBeDefined();
    expect(item?.delete).toBeDefined();
    expect(item?.get?.operationId).toBe("Product_findById");
  });

  it("adds bearerAuth security scheme when requested", () => {
    const spec = generateOpenApiSpec({
      info: { title: "Test API", version: "1.0.0" },
      bearerAuth: true,
      entities: [
        { path: "/products", name: "Product", schemas: entitySchemas },
      ],
    });

    expect(spec.components?.securitySchemes).toHaveProperty("bearerAuth");
    expect(spec.paths["/products"]?.get?.security).toEqual([
      { bearerAuth: [] },
    ]);
  });

  it("does not add security when bearerAuth is false", () => {
    const spec = generateOpenApiSpec({
      info: { title: "Test API", version: "1.0.0" },
      entities: [
        { path: "/products", name: "Product", schemas: entitySchemas },
      ],
    });

    expect(spec.components).toBeUndefined();
    expect(spec.paths["/products"]?.get?.security).toBeUndefined();
  });

  it("supports multiple entities", () => {
    const spec = generateOpenApiSpec({
      info: { title: "Test API", version: "1.0.0" },
      entities: [
        { path: "/products", name: "Product", schemas: entitySchemas },
        { path: "/orders", name: "Order", schemas: entitySchemas },
      ],
    });

    expect(Object.keys(spec.paths)).toHaveLength(4);
    expect(spec.paths).toHaveProperty("/orders");
    expect(spec.paths).toHaveProperty("/orders/{id}");
  });
});

describe("schemaToJsonSchema", () => {
  it("converts an Effect Schema to a JSON Schema object", () => {
    const jsonSchema = schemaToJsonSchema(S.String);
    expect(typeof jsonSchema).toBe("object");
    expect(jsonSchema).not.toBeNull();
  });
});
