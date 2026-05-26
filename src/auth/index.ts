/**
 * @module auth
 * @description Auth middleware and Effect actor context for @tesserakit/server.
 *
 * @example
 * ```ts
 * import { withJwt, Actor, ActorLayer } from "@tesserakit/server/auth";
 * ```
 */

export { Actor, ActorLayer } from "./context";

export { withJwt, withSession, ACTOR_KEY } from "./middleware";

export type { ActorFields, JwtAuthConfig, SessionAuthConfig } from "./types";
