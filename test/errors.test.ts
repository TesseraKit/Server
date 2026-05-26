import { describe, it, expect } from "vitest";
import {
  EntityNotFoundError,
  EntityConflictError,
  EntityValidationError,
  RepositoryError,
  UnauthorizedError,
  ForbiddenError,
} from "../../Core/src/errors";
import { mapDomainError } from "../src/errors/mapper";
import { HTTP_STATUS } from "../src/errors/types";

describe("mapDomainError", () => {
  it("maps EntityNotFoundError → HttpNotFoundError (404)", () => {
    const err = new EntityNotFoundError({
      entity: "Person",
      id: "test:person:01",
    });
    const http = mapDomainError(err);
    expect(http._tag).toBe("HttpNotFoundError");
    expect(HTTP_STATUS[http._tag]).toBe(404);
    expect(http.message).toBe(err.message);
  });

  it("maps EntityConflictError → HttpConflictError (409)", () => {
    const err = new EntityConflictError({
      entity: "Person",
      field: "email",
      value: "alice@example.com",
    });
    const http = mapDomainError(err);
    expect(http._tag).toBe("HttpConflictError");
    expect(HTTP_STATUS[http._tag]).toBe(409);
  });

  it("maps EntityValidationError → HttpUnprocessableError (422)", () => {
    const err = new EntityValidationError({
      entity: "Event",
      field: "endDate",
      message: "endDate must be after startDate",
    });
    const http = mapDomainError(err);
    expect(http._tag).toBe("HttpUnprocessableError");
    expect(HTTP_STATUS[http._tag]).toBe(422);
  });

  it("maps RepositoryError → HttpInternalError (500)", () => {
    const err = new RepositoryError({
      operation: "findById",
      entity: "Person",
      cause: new Error("DB timeout"),
    });
    const http = mapDomainError(err);
    expect(http._tag).toBe("HttpInternalError");
    expect(HTTP_STATUS[http._tag]).toBe(500);
    // cause must not leak into the message
    expect(http.message).not.toContain("timeout");
  });

  it("maps UnauthorizedError → HttpUnauthorizedError (401)", () => {
    const err = new UnauthorizedError({ reason: "Session expired" });
    const http = mapDomainError(err);
    expect(http._tag).toBe("HttpUnauthorizedError");
    expect(HTTP_STATUS[http._tag]).toBe(401);
  });

  it("maps ForbiddenError → HttpForbiddenError (403)", () => {
    const err = new ForbiddenError({ action: "delete", entity: "Person" });
    const http = mapDomainError(err);
    expect(http._tag).toBe("HttpForbiddenError");
    expect(HTTP_STATUS[http._tag]).toBe(403);
  });
});

describe("HTTP_STATUS", () => {
  it("has an entry for every HTTP error tag", () => {
    const expectedTags = [
      "HttpBadRequestError",
      "HttpUnauthorizedError",
      "HttpForbiddenError",
      "HttpNotFoundError",
      "HttpConflictError",
      "HttpUnprocessableError",
      "HttpInternalError",
    ];
    for (const tag of expectedTags) {
      expect(HTTP_STATUS).toHaveProperty(tag);
      expect(typeof HTTP_STATUS[tag as keyof typeof HTTP_STATUS]).toBe(
        "number",
      );
    }
  });
});
