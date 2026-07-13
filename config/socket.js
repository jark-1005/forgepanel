import {
  Server,
} from "socket.io";

import terminalSocket from "../modules/terminal/sockets/terminal.socket.js";

import monitoringSocket from "../modules/monitoring/sockets/monitoring.socket.js";

import filesystemSocket from "../modules/filesystem/sockets/filesystem.socket.js";

import deploymentSocket, {
  registerDeploymentEventBridge,
} from "../modules/deployments/sockets/deployments.socket.js";

import backupsSocket from "../modules/backups/sockets/backups.socket.js";

import {
  registerDomainSocket,
} from "../modules/domains/sockets/domains.socket.js";

import {
  registerDnsSocket,
} from "../modules/dns/sockets/dns.socket.js";

import {
  registerSslSocket,
} from "../modules/ssl/sockets/ssl.socket.js";

export default function initializeSocket(
  server
) {
  const io =
    new Server(
      server,
      {
        cors: {
          origin:
            "*",

          credentials:
            true,
        },
      }
    );

  /*
  -------------------------------------------------------
  STANDARD SOCKET MODULES
  -------------------------------------------------------
  */

  terminalSocket(io);

  monitoringSocket(io);

  filesystemSocket(io);

  backupsSocket(io);

  /*
  -------------------------------------------------------
  DOMAIN SOCKET
  -------------------------------------------------------
  */

  registerDomainSocket(
    io
  );

  /*
  -------------------------------------------------------
  DNS SOCKET
  -------------------------------------------------------
  */

  registerDnsSocket(
    io
  );

  /*
  -------------------------------------------------------
  SSL SOCKET
  -------------------------------------------------------
  */

  registerSslSocket(
    io
  );

  /*
  -------------------------------------------------------
  DEPLOYMENT SOCKET
  -------------------------------------------------------
  */

  io.on(
    "connection",
    (socket) => {
      deploymentSocket(
        io,
        socket
      );
    }
  );

  /*
  -------------------------------------------------------
  DEPLOYMENT EVENT BRIDGE
  -------------------------------------------------------
  */

  registerDeploymentEventBridge(
    io
  );

  return io;
}