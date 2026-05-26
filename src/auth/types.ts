/**
 * @module auth/types
 * @description Type definitions for the auth module.
 */

import type { UrnType } from "@tesserakit/core/id";

/**
 * The resolved actor (authenticated user/service) injected into the Effect context.
 */
export interface ActorFields {
  /** The actor's URN — identifies who is performing the action */
  readonly id: UrnType;
  /** Roles assigned to the actor — used for permission checks */
  readonly roles: ReadonlyArray<string>;
  /** Raw claims from the JWT/session, available for custom permission logic */
  readonly claims?: Readonly<Record<string, unknown>>;
}

/**
 * Configuration for JWT-based auth middleware.
 */
export interface JwtAuthConfig {
  /**
   * Resolves and verifies a raw JWT string.
   * Should return `ActorFields` on success or throw/return null on failure.
   */
  readonly verify: (token: string) => Promise<ActorFields | null>;

  /**
   * Header to read the token from.
   * @default "Authorization" (expects "Bearer <token>")
   */
  readonly header?: string;
}

/**
 * Configuration for session-based auth middleware.
 */
export interface SessionAuthConfig {
  /**
   * Resolves an actor from a session ID.
   * Should return `ActorFields` on success or null if session is invalid/expired.
   */
  readonly resolve: (sessionId: string) => Promise<ActorFields | null>;

  /**
   * Cookie name holding the session ID.
   * @default "session"
   */
  readonly cookieName?: string;
}
