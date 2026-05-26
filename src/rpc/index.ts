/**
 * @module rpc
 * @description Effect RPC layer for @tesserakit/server.
 *
 * @example
 * ```ts
 * import { createCrudProcedures, createRpcGroup, buildRpcHandler } from "@tesserakit/server/rpc";
 * ```
 */

export { createCrudProcedures } from "./procedures";
export type { CrudProcedures } from "./procedures";

export { createRpcGroup } from "./router";

export { buildRpcHandler } from "./handler";
