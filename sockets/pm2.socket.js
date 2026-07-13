// pm2.socket.js

import pm2Events, { PM2_EVENTS } from "../events/pm2.events.js";

/**
 * Wires the internal PM2 event bus to a Socket.IO namespace so connected
 * clients receive real-time updates whenever a PM2 action occurs.
 *
 * Call once during app bootstrap, e.g.:
 *   import { registerPM2Socket } from "./modules/pm2/sockets/pm2.socket.js";
 *   registerPM2Socket(io);
 */
export function registerPM2Socket(io) {
  const namespace = io.of("/pm2");

  namespace.on("connection", (socket) => {
    socket.on("subscribe", (serverId) => {
      socket.join(`server:${serverId}`);
    });

    socket.on("unsubscribe", (serverId) => {
      socket.leave(`server:${serverId}`);
    });
  });

  Object.values(PM2_EVENTS).forEach((eventName) => {
    pm2Events.on(eventName, (payload) => {
      namespace.to(`server:${payload.serverId}`).emit(eventName, payload);
    });
  });

  return namespace;
}

export default { registerPM2Socket };
