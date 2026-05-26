/**
 * @module service/define
 * @description `defineService` — simplified service factory that accepts plain
 * async functions (or full Effect programs) as handlers.
 *
 * Each handler may return:
 * - A **plain value** (sync) — e.g. `create: (input, meta) => ({ ...input, ...meta })`
 * - A **Promise** — e.g. `create: async (input, meta) => db.insert(input, meta)`
 * - A full **Effect** — e.g. `create: (input, meta) => Effect.tryPromise(…)`
 *
 * The framework detects which style is used and wraps it appropriately.
 * Throwing a `DomainError` from any handler is caught and propagated as a
 * typed domain failure — no manual `Effect.fail` required.
 *
 * Any handler you omit falls back to the built-in in-memory implementation,
 * so you only need to write the logic that differs from the default.
 *
 * By default, `create` receives `CreateDto<T>` and `update` receives
 * `UpdateDto<T>`. You can override these with custom DTO type parameters:
 *
 * @example
 * ```ts
 * import { defineService, type CreateDto } from "@tesserakit/server/service";
 * import type { Person } from "./person.schema";
 *
 * // Minimal — everything in-memory, fully typed
 * const personService = defineService<Person>("Person", {});
 *
 * // Simple async, no Effect — input is CreateDto<Person>, fully inferred
 * const personService = defineService<Person>("Person", {
 *   create: async (input, meta) => {
 *     // input: { firstName: string; lastName: string; email: string; age?: number }
 *     if (await emailExists(input.email)) throw new EntityConflictError(…);
 *     return { ...input, ...meta };
 *   },
 * });
 *
 * // Custom DTO — narrow the input type for stricter validation
 * interface CreatePersonDto { firstName: string; lastName: string; email: string }
 * const personService = defineService<Person, CreatePersonDto>("Person", {
 *   create: async (input: CreatePersonDto, meta) => ({ ...input, age: 0, ...meta }),
 * });
 *
 * // Mix — async for some, full Effect for others
 * const personService = defineService<Person>("Person", {
 *   findMany: (input) => Effect.gen(function* () { … }),
 *   create:   async (input, meta) => ({ ...input, ...meta }),
 * });
 * ```
 */

import { Effect } from "effect";
import { EntityNotFoundError } from "@tesserakit/core/errors";
import type { DomainError } from "@tesserakit/core/errors";
import type { UrnType } from "@tesserakit/core/id";
import type {
  PaginatedResponseType,
  PaginationParams,
  QueryFilters,
} from "@tesserakit/core/schema";
import type {
  CrudService,
  AuditMeta,
  UpdateMeta,
  SoftDeleteMeta,
  CreateDto,
  UpdateDto,
} from "../http/router/crud-router";
import { createInMemoryCrudService } from "./in-memory";

// Re-export DTO types so consumers can import from one place
export type { AuditFieldKeys, CreateDto, UpdateDto } from "../http/router/crud-router";

// ---------------------------------------------------------------------------
// Internal types
// ---------------------------------------------------------------------------

type WithId = { readonly id: UrnType };

/**
 * A handler return value that can be a plain value, a Promise, or an Effect.
 * The framework lifts it into an Effect automatically.
 */
export type MaybeEffect<T> =
  | T
  | Promise<T>
  | Effect.Effect<T, DomainError>;

// ---------------------------------------------------------------------------
// Lifting helpers
// ---------------------------------------------------------------------------

/** Lift any `MaybeEffect<T>` into `Effect<T, DomainError>`. */
const lift = <T>(value: MaybeEffect<T>): Effect.Effect<T, DomainError> => {
  if (Effect.isEffect(value)) return value as Effect.Effect<T, DomainError>;
  if (value instanceof Promise) {
    return Effect.tryPromise({
      try: () => value,
      catch: (e) => e as DomainError,
    });
  }
  return Effect.succeed(value as T);
};

/**
 * Wrap a plain/async/Effect handler so synchronous throws are captured
 * as Effect failures.
 */
const wrap =
  <Args extends unknown[], T>(
    fn: (...args: Args) => MaybeEffect<T>,
  ): ((...args: Args) => Effect.Effect<T, DomainError>) =>
  (...args) => {
    let result: MaybeEffect<T>;
    try {
      result = fn(...args);
    } catch (e) {
      return Effect.fail(e as DomainError);
    }
    return lift(result);
  };

// ---------------------------------------------------------------------------
// SimpleHandlers interface
// ---------------------------------------------------------------------------

/**
 * Partial handler map for `defineService`.
 *
 * Type parameters let you customise the create/update DTO shapes:
 * - `TCreate` — defaults to `CreateDto<T>` (all business fields, no audit fields)
 * - `TUpdate` — defaults to `UpdateDto<T>` (partial business fields, no audit fields)
 *
 * Every method is optional — omit any you want to keep as the in-memory default.
 * Each handler may return a plain value, a `Promise`, or a full `Effect`.
 *
 * `findById` may also return `null` or `undefined` — the framework converts
 * those to an `EntityNotFoundError` automatically.
 */
export interface SimpleHandlers<
  T extends WithId,
  TCreate = CreateDto<T>,
  TUpdate = UpdateDto<T>,
> {
  readonly findMany?: (input: {
    filters?: QueryFilters;
    pagination?: PaginationParams;
  }) => MaybeEffect<PaginatedResponseType<T>>;

  /**
   * Return `null` or `undefined` to signal "not found" — the framework
   * converts those to `EntityNotFoundError` so you don't have to.
   */
  readonly findById?: (id: UrnType) => MaybeEffect<T | null | undefined>;

  /**
   * @param input  User-supplied fields. Defaults to `CreateDto<T>`.
   *               Pass a custom `TCreate` type parameter to `defineService` to override.
   * @param meta   Auto-generated audit fields (`id`, timestamps, actor refs)
   */
  readonly create?: (input: TCreate, meta: AuditMeta) => MaybeEffect<T>;

  /**
   * @param id    Entity identifier (`UrnType`)
   * @param data  Partial business fields. Defaults to `UpdateDto<T>`.
   *              Pass a custom `TUpdate` type parameter to `defineService` to override.
   * @param meta  Auto-generated update fields (`updatedAt`, `updatedBy`)
   */
  readonly update?: (
    id: UrnType,
    data: TUpdate,
    meta: UpdateMeta,
  ) => MaybeEffect<T>;

  readonly delete?: (id: UrnType) => MaybeEffect<void>;

  readonly softDelete?: (
    id: UrnType,
    meta: SoftDeleteMeta,
  ) => MaybeEffect<void>;
}

// ---------------------------------------------------------------------------
// defineService
// ---------------------------------------------------------------------------

/**
 * Create a fully type-safe `CrudService<T>` from plain handler functions.
 *
 * **Type parameters:**
 * - `T` — entity type (must have an `id: UrnType` field)
 * - `TCreate` — create DTO type (defaults to `CreateDto<T>`)
 * - `TUpdate` — update DTO type (defaults to `UpdateDto<T>`)
 *
 * Handlers may return plain values, Promises, or Effects.
 * Any handler you omit falls back to the built-in in-memory implementation.
 *
 * @param entityName - Used in error messages (e.g. `"Person"`)
 * @param handlers   - Partial set of operation handlers
 */
export const defineService = <
  T extends WithId,
  TCreate = CreateDto<T>,
  TUpdate = UpdateDto<T>,
>(
  entityName: string,
  handlers: SimpleHandlers<T, TCreate, TUpdate>,
): CrudService<T> => {
  const fallback = createInMemoryCrudService<T>(entityName);

  const findMany: CrudService<T>["findMany"] = handlers.findMany
    ? wrap(handlers.findMany)
    : fallback.findMany;

  const findById: CrudService<T>["findById"] = handlers.findById
    ? (id) =>
        wrap(handlers.findById!)(id).pipe(
          Effect.flatMap((result) => {
            if (result == null) {
              return Effect.fail(
                new EntityNotFoundError({ entity: entityName, id }) as DomainError,
              );
            }
            return Effect.succeed(result as T);
          }),
        )
    : fallback.findById;

  // The router always passes CreateDto<T>. If TCreate is a custom type, we cast
  // at the boundary — the developer controls that contract via the type parameter.
  const create: CrudService<T>["create"] = handlers.create
    ? (input, meta) =>
        wrap(handlers.create!)(input as unknown as TCreate, meta)
    : fallback.create;

  // Same pattern for update: router passes UpdateDto<T>, cast to TUpdate.
  const update: CrudService<T>["update"] = handlers.update
    ? (id, data, meta) =>
        wrap(handlers.update!)(id, data as unknown as TUpdate, meta)
    : fallback.update;

  const del: CrudService<T>["delete"] = handlers.delete
    ? wrap(handlers.delete)
    : fallback.delete;

  const softDelete: CrudService<T>["softDelete"] = handlers.softDelete
    ? wrap(handlers.softDelete)
    : fallback.softDelete;

  return { findMany, findById, create, update, delete: del, softDelete };
};
