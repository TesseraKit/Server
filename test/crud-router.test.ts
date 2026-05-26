import { describe, it, expect } from "vitest";
import { Hono } from "hono";
import { Effect } from "effect";
import { createEntitySchema, createCrudSchemas } from "../../Core/src/schema";
import { Schema as S } from "effect";
import {
  EntityNotFoundError,
  EntityConflictError,
} from "../../Core/src/errors";
import { createCrudRouter } from "../src/http/router/crud-router";
import type { CrudService } from "../src/http/router/crud-router";
import type { UrnType } from "../../Core/src/id";

// ── Test entity setup ─────────────────────────────────────────────────────

const NoteSchema = createEntitySchema("Note", {
  title: S.String.pipe(S.minLength(1)),
  body: S.optional(S.String),
});

type Note = S.Schema.Type<typeof NoteSchema>;
const NoteCrud = createCrudSchemas(NoteSchema, "Note");

// ── Mock service ──────────────────────────────────────────────────────────

const mockNote: Note = {
  id: "test:note:01ARZ3NDEKTSV4RRFFQ69G5FAV" as UrnType,
  title: "Hello",
  body: "World",
  createdAt: new Date(),
  updatedAt: new Date(),
  createdBy: undefined,
  updatedBy: undefined,
};

const mockService: CrudService<Note> = {
  findMany: () =>
    Effect.succeed({
      data: [mockNote],
      meta: {
        total: 1,
        limit: 20,
        offset: 0,
        hasMore: false,
        totalPages: 1,
        currentPage: 1,
      },
    }),

  findById: (id) =>
    id === mockNote.id
      ? Effect.succeed(mockNote)
      : Effect.fail(new EntityNotFoundError({ entity: "Note", id })),

  create: (_input, _meta) => Effect.succeed(mockNote),

  update: (_id, _data, _meta) => Effect.succeed(mockNote),

  delete: (_id) => Effect.succeed(undefined),
};

// ── Router under test ─────────────────────────────────────────────────────

const app = new Hono();
app.route("/notes", createCrudRouter(NoteCrud, mockService, { app: "test", entity: "note" }));

// ── Tests ─────────────────────────────────────────────────────────────────

describe("createCrudRouter", () => {
  it("GET / returns paginated list", async () => {
    const res = await app.request("/notes");
    expect(res.status).toBe(200);
    const body = (await res.json()) as { data: Note[]; meta: unknown };
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data).toHaveLength(1);
    expect(body.data[0]?.title).toBe("Hello");
  });

  it("GET /:id returns entity when found", async () => {
    const res = await app.request(`/notes/${mockNote.id}`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as Note;
    expect(body.id).toBe(mockNote.id);
  });

  it("GET /:id returns 404 for unknown id", async () => {
    const res = await app.request(
      "/notes/test:note:UNKNOWNID00000000000000000",
    );
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe("HttpNotFoundError");
  });

  it("POST / creates entity and returns 201", async () => {
    const res = await app.request("/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New Note" }),
    });
    expect(res.status).toBe(201);
  });

  it("POST / returns 400 for invalid JSON", async () => {
    const res = await app.request("/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not-json",
    });
    expect(res.status).toBe(400);
  });

  it("PATCH /:id updates entity", async () => {
    const res = await app.request(`/notes/${mockNote.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Updated" }),
    });
    expect(res.status).toBe(200);
  });

  it("DELETE /:id returns 204", async () => {
    const res = await app.request(`/notes/${mockNote.id}`, {
      method: "DELETE",
    });
    expect(res.status).toBe(204);
  });
});

describe("createCrudRouter — conflict mapping", () => {
  const conflictService: CrudService<Note> = {
    ...mockService,
    create: (_input) =>
      Effect.fail(
        new EntityConflictError({
          entity: "Note",
          field: "title",
          value: "Hello",
        }),
      ),
  };

  const conflictApp = new Hono();
  conflictApp.route("/notes", createCrudRouter(NoteCrud, conflictService, { app: "test", entity: "note" }));

  it("POST / returns 409 on conflict", async () => {
    const res = await conflictApp.request("/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Hello" }),
    });
    expect(res.status).toBe(409);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe("HttpConflictError");
  });
});
