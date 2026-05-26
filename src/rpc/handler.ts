/**
 * @module rpc/handler
 * @description Bridges @effect/rpc's HTTP app to a Hono-compatible fetch handler.
 *
 * Uses `RpcServer.toWebHandler` which properly manages the Effect runtime,
 * scope lifecycle, and JSON serialization internally.
 *
 * Usage:
 * 1. Build your RPC group with `createRpcGroup`
 * 2. Implement handlers as a plain object and create a layer via `group.toLayer`
 * 3. Call `buildRpcHandler(group, handlerLayer)` to get a fetch-compatible handler
 * 4. Mount it in Hono with `app.post("/rpc", (c) => rpcHandler(c.req.raw))`
 *
 * @example
 * ```ts
 * import { Hono } from "hono";
 * import { buildRpcHandler } from "@tesserakit/server/rpc";
 *
 * const PersonGroup = createRpcGroup(PersonProcedures);
 * const personHandlerLayer = PersonGroup.toLayer({ "Person.FindMany": ... });
 *
 * const { handler: rpcFetchHandler } = buildRpcHandler(PersonGroup, personHandlerLayer);
 *
 * const app = new Hono();
 * app.post("/rpc", (c) => rpcFetchHandler(c.req.raw));
 * ```
 */

import { RpcServer, RpcSerialization } from "@effect/rpc";
import { Layer } from "effect";
import type { RpcGroup } from "@effect/rpc";
import type { Rpc } from "@effect/rpc";

/**
 * Converts an `RpcGroup` + a handler `Layer` into a standard fetch handler
 * `(request: Request) => Promise<Response>` that Hono (or any fetch-compatible
 * runtime) can call directly.
 *
 * JSON serialization is used (`Content-Type: application/json`).
 * The Effect runtime scope is managed automatically.
 *
 * @param group - The `RpcGroup` containing all procedure definitions
 * @param handlerLayer - A `Layer` providing the implementations for each procedure
 * @returns An object with `handler` (the fetch handler) and `dispose` (cleanup fn)
 */
export const buildRpcHandler = <Rpcs extends Rpc.Any, LE, LR>(
  group: RpcGroup.RpcGroup<Rpcs>,
  handlerLayer: Layer.Layer<Rpc.ToHandler<Rpcs>, LE, LR>,
): { handler: (request: Request) => Promise<Response>; dispose: () => Promise<void> } => {
  const fullLayer = Layer.mergeAll(
    handlerLayer as Layer.Layer<never>,
    RpcSerialization.layerJson,
  );

  return RpcServer.toWebHandler(group, { layer: fullLayer });
};
