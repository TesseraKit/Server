/**
 * @module service
 * @description Built-in `CrudService` implementations.
 *
 * @example
 * ```ts
 * import { createInMemoryCrudService } from "@tesserakit/server/service";
 * ```
 */

export { createInMemoryCrudService } from "./in-memory";
export { defineService } from "./define";
export type { SimpleHandlers, MaybeEffect, AuditFieldKeys, CreateDto, UpdateDto } from "./define";
