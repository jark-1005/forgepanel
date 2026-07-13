import jwt from "jsonwebtoken";

import env from "../../../config/env.js";

import serverRepository from "../../servers/repositories/server.repository.js";

import domainEvents, {
  DOMAIN_EVENTS,
} from "../events/domains.events.js";

function extractToken(
  socket
) {
  const authToken =
    socket.handshake.auth?.token;

  if (
    typeof authToken ===
      "string" &&
    authToken.length > 0
  ) {
    return authToken.replace(
      /^Bearer\s+/i,
      ""
    );
  }

  const authorization =
    socket.handshake.headers
      ?.authorization;

  if (
    typeof authorization ===
      "string" &&
    authorization.startsWith(
      "Bearer "
    )
  ) {
    return authorization.substring(
      7
    );
  }

  return null;
}

export function registerDomainSocket(
  io
) {
  const namespace =
    io.of(
      "/domains"
    );

  namespace.use(
    (
      socket,
      next
    ) => {
      const token =
        extractToken(
          socket
        );

      if (!token) {
        return next(
          new Error(
            "Unauthorized"
          )
        );
      }

      try {
        const decoded =
          jwt.verify(
            token,
            env.JWT_SECRET
          );

        socket.user = {
          ...decoded,

          _id:
            decoded.id,
        };

        next();
      } catch {
        next(
          new Error(
            "Invalid Token"
          )
        );
      }
    }
  );

  namespace.on(
    "connection",
    (
      socket
    ) => {
      socket.on(
        "subscribe",
        async (
          serverId,
          callback
        ) => {
          try {
            const server =
              await serverRepository
                .findById(
                  serverId
                );

            if (!server) {
              throw new Error(
                "Server not found."
              );
            }

            if (
              server.createdBy
                .toString() !==
              socket.user._id
                .toString()
            ) {
              throw new Error(
                "Forbidden."
              );
            }

            await socket.join(
              `server:${serverId}`
            );

            if (
              typeof callback ===
              "function"
            ) {
              callback({
                success: true,
              });
            }
          } catch (
            error
          ) {
            if (
              typeof callback ===
              "function"
            ) {
              callback({
                success: false,

                message:
                  error.message,
              });
            }
          }
        }
      );

      socket.on(
        "unsubscribe",
        async (
          serverId
        ) => {
          await socket.leave(
            `server:${serverId}`
          );
        }
      );
    }
  );

  Object.values(
    DOMAIN_EVENTS
  ).forEach(
    (
      eventName
    ) => {
      domainEvents.on(
        eventName,
        (
          payload
        ) => {
          namespace
            .to(
              `server:${payload.serverId}`
            )
            .emit(
              eventName,
              payload
            );
        }
      );
    }
  );

  return namespace;
}

export default {
  registerDomainSocket,
};