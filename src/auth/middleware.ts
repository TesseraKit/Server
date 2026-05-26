/**
 * @module auth/middleware
 * @description Hono middleware factories for JWT and session-based authentication.
 *
 * Each middleware:
 * 1. Extracts credentials from the request (Authorization header / cookie)
 * 2. Resolves them to an `ActorFields` object via a user-supplied callback
 * 3. Stores the actor in Hono's context variable (`c.set("actor", ...)`)
 *    for downstream handlers to access
 *
 * If credentials are missing or invalid, the middleware short-circuits with
 * an HTTP 401 response before the handler runs.
 *
 * @example
 * ```ts
 * import { withJwt } from "@tesserakit/server/auth";
 *
 * app.use("/api/*", withJwt({
 *   verify: async (token) => myJwtVerify(token),
 * }));
 * ```
 */

import type { MiddlewareHandler } from "hono";
import { getCookie } from "hono/cookie";
import { HttpUnauthorizedError } from "../errors/http";
import { sendHttpError } from "../errors/mapper";
import type { ActorFields, JwtAuthConfig, SessionAuthConfig } from "./types";

// Hono context variable key — shared across middleware and handlers
export const ACTOR_KEY = "actor" as const;

// ---------------------------------------------------------------------------
// JWT middleware
// ---------------------------------------------------------------------------

/**
 * Creates Hono middleware that validates a Bearer JWT and injects the resolved
 * actor into `c.var.actor`.
 *
 * @param config - JWT verification config
 *
 * @example
 * ```ts
 * app.use("/api/*", withJwt({ verify: myVerifyFn }));
 *
 * app.get("/api/me", (c) => {
 *   const actor = c.var.actor;
 *   return c.json({ id: actor.id });
 * });
 * ```
 */
export const withJwt = (config: JwtAuthConfig): MiddlewareHandler => {
  const headerName = config.header ?? "Authorization";

  return async (c, next) => {
    const headerValue = c.req.header(headerName);

    if (!headerValue) {
      return sendHttpError(
        c,
        new HttpUnauthorizedError({ message: "Authorization header missing" }),
      );
    }

    const token = headerValue.startsWith("Bearer ")
      ? headerValue.slice(7)
      : headerValue;

    let actor: ActorFields | null = null;

    try {
      actor = await config.verify(token);
    } catch {
      return sendHttpError(
        c,
        new HttpUnauthorizedError({ message: "Token verification failed" }),
      );
    }

    if (!actor) {
      return sendHttpError(
        c,
        new HttpUnauthorizedError({ message: "Invalid or expired token" }),
      );
    }

    c.set(ACTOR_KEY, actor);
    await next();
  };
};

// ---------------------------------------------------------------------------
// Session middleware
// ---------------------------------------------------------------------------

/**
 * Creates Hono middleware that resolves a session cookie to an actor and
 * injects it into `c.var.actor`.
 *
 * @param config - Session resolution config
 *
 * @example
 * ```ts
 * app.use("/api/*", withSession({ resolve: mySessionStore.get }));
 * ```
 */
export const withSession = (config: SessionAuthConfig): MiddlewareHandler => {
  const cookieName = config.cookieName ?? "session";

  return async (c, next) => {
    const sessionId = getCookie(c, cookieName);

    if (!sessionId) {
      return sendHttpError(
        c,
        new HttpUnauthorizedError({ message: "Session cookie missing" }),
      );
    }

    let actor: ActorFields | null = null;

    try {
      actor = await config.resolve(sessionId);
    } catch {
      return sendHttpError(
        c,
        new HttpUnauthorizedError({ message: "Session resolution failed" }),
      );
    }

    if (!actor) {
      return sendHttpError(
        c,
        new HttpUnauthorizedError({ message: "Invalid or expired session" }),
      );
    }

    c.set(ACTOR_KEY, actor);
    await next();
  };
};
