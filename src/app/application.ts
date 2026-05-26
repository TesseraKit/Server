/**
 * @module app/application
 * @description Top-level framework entry point.
 *
 * `createApplication` wires REST routes, RPC endpoints, OpenAPI, and health
 * for every registered entity — from a single schema definition.
 *
 * @example
 * ```ts
 * // Minimum config — in-memory storage, all CRUD out of the box
 * import { createApplication } from "@tesserakit/server/app";
 * import { PersonCrud } from "./person.schema";
 *
 * const app = createApplication({ app: "demo" });
 * app.register("person", PersonCrud);
 * export default { port: 3000, fetch: app.toHono().fetch };
 *
 * // With a custom service (Postgres, Redis, etc.)
 * app.register("person", PersonCrud, myPersonService);
 * ```
 */

import { Hono } from "hono";
import { logger } from "hono/logger";
import { Schema as S } from "effect";
import type { CrudSchemas } from "@tesserakit/core/schema";
import { Urn } from "@tesserakit/core/id";
import type { UrnType } from "@tesserakit/core/id";
import { createCrudRouter } from "../http/router/crud-router";
import type { CrudService } from "../http/router/crud-router";
import { generateAuditMeta, generateUpdateMeta } from "../http/router/audit";
import {
  generateOpenApiSpec,
  schemaToJsonSchema,
} from "../http/openapi/generator";
import { createInMemoryCrudService } from "../service/in-memory";
import { createCrudProcedures, createRpcGroup, buildRpcHandler } from "../rpc";
import { createEntityViewDescriptor } from "@tesserakit/core/schema";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ApplicationOptions {
  /**
   * URN application namespace (e.g. `"myapp"`).
   * Used to generate entity IDs: `myapp:person:<ulid>`
   */
  readonly app: string;

  /** API info embedded in the OpenAPI document. */
  readonly info?: {
    readonly title?: string;
    readonly version?: string;
    readonly description?: string;
  };

  /**
   * When `false`, OpenAPI spec is not exposed at `/openapi.json`.
   * @default true
   */
  readonly openapi?: boolean;

  /**
   * When `false`, health endpoint is not exposed at `/health`.
   * @default true
   */
  readonly health?: boolean;

  /**
   * When `false`, the Hono request logger middleware is not added.
   * @default true
   */
  readonly logger?: boolean;
}

/** Internal registry entry for a registered entity. */
interface EntityEntry<T> {
  readonly name: string;
  readonly crud: CrudSchemas<S.Schema<T>>;
  readonly service: CrudService<T>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyEntityEntry = EntityEntry<any>;

export interface Application {
  /**
   * Register an entity with the application.
   *
   * Automatically exposes:
   * - `GET    /<plural>` — list (REST)
   * - `GET    /<plural>/:id` — fetch by id (REST)
   * - `POST   /<plural>` — create (REST)
   * - `PATCH  /<plural>/:id` — update (REST)
   * - `DELETE /<plural>/:id` — delete (REST)
   * - `POST   /rpc/<plural>` — all five operations via Effect RPC
   *
   * If no `service` is provided, an in-memory implementation is used.
   *
   * @param name    Plural entity path segment, e.g. `"persons"`
   * @param crud    CRUD schemas produced by `createCrudSchemas`
   * @param service Optional custom service implementation
   */
  register<T>(
    name: string,
    crud: CrudSchemas<S.Schema<T>>,
    service?: CrudService<T>,
  ): Application;

  /**
   * Builds and returns the Hono application with all registered entities.
   * Call this once — subsequent calls return the same instance.
   */
  toHono(): Hono;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a TesseraKit application instance.
 *
 * @param options - Application-level configuration
 */
export const createApplication = (options: ApplicationOptions): Application => {
  const entries: AnyEntityEntry[] = [];
  let honoInstance: Hono | undefined;

  const self: Application = {
    register<T>(
      name: string,
      crud: CrudSchemas<S.Schema<T>>,
      service?: CrudService<T>,
    ): Application {
      if (honoInstance) {
        throw new Error(
          `Cannot register entity "${name}" after toHono() has been called.`,
        );
      }
      // Derive the entity URN segment from the name (strip trailing 's' for simple plurals,
      // or just use the name as-is — the URN entity is set separately below).
      const resolvedService =
        service ?? createInMemoryCrudService<T & { id: UrnType }>(name);
      entries.push({ name, crud, service: resolvedService });
      return self;
    },

    toHono(): Hono {
      if (honoInstance) return honoInstance;

      const hono = new Hono();

      if (options.logger !== false) {
        hono.use("*", logger());
      }

      // Track entity specs for OpenAPI
      const openApiEntities: Parameters<
        typeof generateOpenApiSpec
      >[0]["entities"] = [];

      for (const entry of entries) {
        const { name, crud, service } = entry;

        // Derive a URN-safe entity slug: lowercase, strip trailing 's' for simple plurals
        // e.g. "persons" → "person", "categories" stays "categories" (too complex to singularize)
        const entitySlug =
          name.endsWith("s") && name.length > 2 ? name.slice(0, -1) : name;

        // ── REST ──────────────────────────────────────────────────────────
        const restRouter = createCrudRouter(crud, service, {
          app: options.app,
          entity: entitySlug,
        });
        hono.route(`/${name}`, restRouter);

        // ── RPC ───────────────────────────────────────────────────────────
        // Entity name for RPC tags: capitalise first letter, strip trailing 's'
        const rpcEntityName =
          entitySlug.charAt(0).toUpperCase() + entitySlug.slice(1);

        const procedures = createCrudProcedures(crud, rpcEntityName);
        const group = createRpcGroup(procedures);

        const handlerLayer = group.toLayer({
          [`${rpcEntityName}.FindMany`]: (
            input: Parameters<typeof service.findMany>[0],
          ) => service.findMany(input),

          [`${rpcEntityName}.FindById`]: ({ id }: { id: UrnType }) =>
            service.findById(id),

          [`${rpcEntityName}.Create`]: (
            input: Parameters<typeof service.create>[0],
          ) => {
            const meta = generateAuditMeta(options.app, entitySlug);
            return service.create(input, meta);
          },

          [`${rpcEntityName}.Update`]: ({
            id,
            data,
          }: {
            id: UrnType;
            data: Partial<unknown>;
          }) => {
            const meta = generateUpdateMeta();
            return service.update(id, data as never, meta);
          },

          [`${rpcEntityName}.Delete`]: ({ id }: { id: UrnType }) =>
            service.delete(id),
        });

        const { handler: rpcHandler } = buildRpcHandler(group, handlerLayer);
        hono.post(`/rpc/${name}`, (c) => rpcHandler(c.req.raw));

        // ── View descriptor ───────────────────────────────────────────────
        const descriptor = createEntityViewDescriptor(crud.Entity);
        hono.get(`/view/${name}`, (c) => c.json(descriptor));

        // ── OpenAPI entity spec ───────────────────────────────────────────
        openApiEntities.push({
          path: `/${name}`,
          name: rpcEntityName,
          schemas: {
            entity: schemaToJsonSchema(crud.Entity),
            createInput: schemaToJsonSchema(crud.CreateInput),
            updateData: schemaToJsonSchema(crud.UpdateInput),
            findManyInput: schemaToJsonSchema(crud.FindManyInput),
            paginatedResponse: schemaToJsonSchema(crud.PaginatedResponse),
          },
        });
      }

      // ── OpenAPI ───────────────────────────────────────────────────────────
      if (options.openapi !== false) {
        const spec = generateOpenApiSpec({
          info: {
            title: options.info?.title ?? `${options.app} API`,
            version: options.info?.version ?? "1.0.0",
            description: options.info?.description,
          },
          bearerAuth: false,
          entities: openApiEntities,
        });
        hono.get("/openapi.json", (c) => c.json(spec));
      }

      // ── Health ────────────────────────────────────────────────────────────
      if (options.health !== false) {
        hono.get("/health", (c) =>
          c.json({ status: "ok", ts: new Date().toISOString() }),
        );
      }

      honoInstance = hono;
      return hono;
    },
  };

  return self;
};
