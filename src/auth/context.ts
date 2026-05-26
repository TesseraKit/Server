/**
 * @module auth/context
 * @description Effect context service for the resolved actor.
 *
 * Handlers and services that require an authenticated actor declare `Actor`
 * as a dependency in their Effect type signature. The auth middleware provides
 * it via a Layer before the handler runs.
 *
 * @example
 * ```ts
 * import { Actor } from "@tesserakit/server/auth";
 * import { Effect } from "effect";
 *
 * const myHandler = Effect.gen(function* () {
 *   const actor = yield* Actor;
 *   console.log("Request from:", actor.id);
 * });
 * ```
 */

import { Context, Layer } from "effect";
import type { ActorFields } from "./types";

/**
 * Effect context tag for the authenticated actor.
 * Use `yield* Actor` inside an Effect to access the current actor.
 */
export class Actor extends Context.Tag("@tesserakit/server/Actor")<
  Actor,
  ActorFields
>() {}

/**
 * Creates an Effect Layer that provides a concrete `Actor` value.
 * Used by auth middleware to inject the resolved actor into the Effect runtime.
 *
 * @example
 * ```ts
 * const layer = ActorLayer({ id: actorUrn, roles: ["admin"] });
 * Effect.provide(myHandler, layer);
 * ```
 */
export const ActorLayer = (fields: ActorFields): Layer.Layer<Actor> =>
  Layer.succeed(Actor, fields);
