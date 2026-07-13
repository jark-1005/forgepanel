import jwt from "jsonwebtoken";

import env from "../../../config/env.js";

import serverRepository from "../../servers/repositories/server.repository.js";

import dnsEvents, {
  DNS_EVENTS,
} from "../events/dns.events.js";

/*
|--------------------------------------------------------------------------
| EXTRACT TOKEN
|--------------------------------------------------------------------------
*/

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

/*
|--------------------------------------------------------------------------
| REGISTER DNS SOCKET
|--------------------------------------------------------------------------
*/

export function registerDnsSocket(
  io
) {
  const namespace =
    io.of(
      "/dns"
    );

  /*
  |--------------------------------------------------------------------------
  | AUTHENTICATION
  |--------------------------------------------------------------------------
  */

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

  /*
  |--------------------------------------------------------------------------
  | CONNECTION
  |--------------------------------------------------------------------------
  */

  namespace.on(
    "connection",
    (
      socket
    ) => {
      /*
      -------------------------------------------------------
      SUBSCRIBE TO SERVER DNS
      -------------------------------------------------------
      */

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

      /*
      -------------------------------------------------------
      UNSUBSCRIBE
      -------------------------------------------------------
      */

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

  /*
  |--------------------------------------------------------------------------
  | DNS EVENT BRIDGE
  |--------------------------------------------------------------------------
  */

  Object.values(
    DNS_EVENTS
  ).forEach(
    (
      eventName
    ) => {
      dnsEvents.on(
        eventName,
        (
          payload
        ) => {
          if (
            !payload?.serverId
          ) {
            return;
          }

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
  registerDnsSocket,
};