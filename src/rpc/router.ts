/**
 * @module rpc/router
 * @description Creates an @effect/rpc `RpcGroup` from a set of CRUD procedure definitions.
 *
 * The group is the unit passed to `RpcServer.toHttpApp` (or `toWebHandler`)
 * to produce the actual server-side handler.
 *
 * @example
 * ```ts
 * import { createRpcGroup } from "@tesserakit/server/rpc";
 * import { PersonProcedures } from "./person.rpc";
 *
 * const PersonGroup = createRpcGroup(PersonProcedures);
 * ```
 */

import { RpcGroup } from "@effect/rpc";
import type { CrudProcedures } from "./procedures";

/**
 * Wraps CRUD procedure definitions into an `RpcGroup`.
 * Additional procedures can be added via `.add()` on the returned group.
 */
export const createRpcGroup = (procedures: CrudProcedures) =>
  RpcGroup.make(
    procedures.FindMany,
    procedures.FindById,
    procedures.Create,
    procedures.Update,
    procedures.Delete,
  );
