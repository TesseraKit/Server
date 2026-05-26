import { describe, it, expect, vi } from "vitest";
import { Hono } from "hono";
import { withJwt, withSession, ACTOR_KEY } from "../src/auth/middleware";
import type { ActorFields } from "../src/auth/types";

const mockActor: ActorFields = {
  id: "test:user:01ARZ3NDEKTSV4RRFFQ69G5FAV" as never,
  roles: ["admin"],
};

describe("withJwt", () => {
  const verify = vi.fn<[string], Promise<ActorFields | null>>();

  const app = new Hono();
  app.use("/protected/*", withJwt({ verify }));
  app.get("/protected/me", (c) => c.json({ actor: c.var[ACTOR_KEY] }));

  it("returns 401 when Authorization header is missing", async () => {
    const res = await app.request("/protected/me");
    expect(res.status).toBe(401);
  });

  it("returns 401 when verify returns null", async () => {
    verify.mockResolvedValueOnce(null);
    const res = await app.request("/protected/me", {
      headers: { Authorization: "Bearer invalid-token" },
    });
    expect(res.status).toBe(401);
  });

  it("returns 401 when verify throws", async () => {
    verify.mockRejectedValueOnce(new Error("Invalid signature"));
    const res = await app.request("/protected/me", {
      headers: { Authorization: "Bearer bad-token" },
    });
    expect(res.status).toBe(401);
  });

  it("injects actor into context on valid token", async () => {
    verify.mockResolvedValueOnce(mockActor);
    const res = await app.request("/protected/me", {
      headers: { Authorization: "Bearer valid-token" },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { actor: ActorFields };
    expect(body.actor.id).toBe(mockActor.id);
    expect(body.actor.roles).toEqual(["admin"]);
  });

  it("strips Bearer prefix from token before calling verify", async () => {
    verify.mockResolvedValueOnce(mockActor);
    await app.request("/protected/me", {
      headers: { Authorization: "Bearer my-token" },
    });
    expect(verify).toHaveBeenCalledWith("my-token");
  });
});

describe("withSession", () => {
  const resolve = vi.fn<[string], Promise<ActorFields | null>>();

  const app = new Hono();
  app.use("/protected/*", withSession({ resolve, cookieName: "sid" }));
  app.get("/protected/me", (c) => c.json({ actor: c.var[ACTOR_KEY] }));

  it("returns 401 when session cookie is missing", async () => {
    const res = await app.request("/protected/me");
    expect(res.status).toBe(401);
  });

  it("returns 401 when resolve returns null", async () => {
    resolve.mockResolvedValueOnce(null);
    const res = await app.request("/protected/me", {
      headers: { Cookie: "sid=unknown-session" },
    });
    expect(res.status).toBe(401);
  });

  it("injects actor into context on valid session", async () => {
    resolve.mockResolvedValueOnce(mockActor);
    const res = await app.request("/protected/me", {
      headers: { Cookie: "sid=valid-session-id" },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { actor: ActorFields };
    expect(body.actor.id).toBe(mockActor.id);
  });
});
