// pipelines.socket.js

import { EventEmitter } from "node:events";
import constants from "../constants/pipelines.constants.js";

/**
 * Internal event bus. The service emits on this as a deploy run progresses;
 * registerPipelineSocket() below relays those events to connected clients.
 * (No separate pipelines.events.js was provided for this module, so the
 * bus lives here alongside the thing that consumes it.)
 */
class PipelineEventBus extends EventEmitter {}

export const pipelineEvents = new PipelineEventBus();
export const PIPELINE_EVENTS = constants.EVENTS;

/**
 * Wires the internal event bus to a Socket.IO namespace so connected
 * clients receive real-time deploy logs and status changes.
 *
 * Call once during app bootstrap, e.g.:
 *   import { registerPipelineSocket } from "./modules/pipelines/sockets/pipelines.socket.js";
 *   registerPipelineSocket(io);
 */
export function registerPipelineSocket(io) {
  const namespace = io.of("/pipelines");

  namespace.on("connection", (socket) => {
    socket.on("subscribe", (pipelineId) => {
      socket.join(`pipeline:${pipelineId}`);
    });

    socket.on("unsubscribe", (pipelineId) => {
      socket.leave(`pipeline:${pipelineId}`);
    });
  });

  Object.values(PIPELINE_EVENTS).forEach((eventName) => {
    pipelineEvents.on(eventName, (payload) => {
      namespace.to(`pipeline:${payload.pipelineId}`).emit(eventName, payload);
    });
  });

  return namespace;
}

export default { registerPipelineSocket };
