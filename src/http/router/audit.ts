/**
 * @module http/router/audit
 * @description Shared helpers for generating audit metadata.
 *
 * These are used both by `createCrudRouter` (REST) and `createApplication`
 * (RPC) so audit field generation is never duplicated.
 */

import { Urn } from "@tesserakit/core/id";
import type { UrnType } from "@tesserakit/core/id";
import type { AuditMeta, UpdateMeta, SoftDeleteMeta } from "./crud-router";

/**
 * Generates full audit metadata for a create operation.
 *
 * @param app     URN application namespace (e.g. `"myapp"`)
 * @param entity  URN entity name (e.g. `"person"`)
 * @param actorId Optional actor URN (from auth middleware)
 */
export const generateAuditMeta = (
  app: string,
  entity: string,
  actorId?: UrnType,
): AuditMeta => {
  const now = new Date();
  return {
    id: Urn.create(app, entity),
    createdAt: now,
    updatedAt: now,
    createdBy: actorId,
    updatedBy: actorId,
  };
};

/**
 * Generates update metadata for a partial update operation.
 *
 * @param actorId Optional actor URN
 */
export const generateUpdateMeta = (actorId?: UrnType): UpdateMeta => ({
  updatedAt: new Date(),
  updatedBy: actorId,
});

/**
 * Generates soft-delete metadata.
 *
 * @param actorId Optional actor URN
 */
export const generateSoftDeleteMeta = (actorId?: UrnType): SoftDeleteMeta => ({
  deletedAt: new Date(),
  deletedBy: actorId,
  isDeleted: true,
});
