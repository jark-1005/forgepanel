import { createHash } from "crypto";

import SSHClient from "./ssh.client.js";
import SSH_CONSTANTS from "./ssh.constants.js";
import sshHealth from "./ssh.health.js";

import {
  resolveSSHCredentials,
} from "./ssh.credentials.js";

class SSHPool {
  constructor() {
    this.connections = new Map();
    this.pendingConnections = new Map();

   this.cleanupInterval = setInterval(() => {
  this.cleanupIdleConnections();
}, SSH_CONSTANTS.CLEANUP_INTERVAL);

    this.registerShutdownHooks();
  }

  /*
  -------------------------------------------------------
  CONNECTION SIGNATURE
  -------------------------------------------------------
  */

  generateCredentialSignature(server) {
    const credentialData = JSON.stringify({
      host: server.ipAddress,
      port:
        server.sshPort ||
        SSH_CONSTANTS.DEFAULT_PORT,
      username: server.username,
      authType: server.authType,
      password: server.password || null,
      privateKey: server.privateKey || null,
      passphrase: server.passphrase || null,
    });

    return createHash("sha256")
      .update(credentialData)
      .digest("hex");
  }

  /*
  -------------------------------------------------------
  GET CONNECTION
  -------------------------------------------------------
  */

  async get(server) {
    const key = server._id.toString();

    const resolvedServer =
      await resolveSSHCredentials(server);

    const credentialSignature =
      this.generateCredentialSignature(
        resolvedServer
      );

    /*
    -------------------------------------------------------
    EXISTING CONNECTION
    -------------------------------------------------------
    */

    if (this.connections.has(key)) {
      const connection =
        this.connections.get(key);

      /*
       * Credentials changed.
       * Destroy stale SSH connection.
       */
      if (
        connection.credentialSignature !==
        credentialSignature
      ) {
        this.disconnect(key);
      } else {
        const healthy =
          await sshHealth.check(connection);

        if (healthy) {
          connection.lastUsed = Date.now();
          connection.uses++;

          return connection.client;
        }

        this.disconnect(key);
      }
    }

    /*
    -------------------------------------------------------
    PREVENT DUPLICATE CONNECTIONS
    -------------------------------------------------------
    */

    if (this.pendingConnections.has(key)) {
      return this.pendingConnections.get(key);
    }

    /*
    -------------------------------------------------------
    POOL LIMIT
    -------------------------------------------------------
    */

    if (
      this.connections.size >=
      SSH_CONSTANTS.MAX_CONNECTIONS
    ) {
      this.removeOldestConnection();
    }

    const promise = this.createConnection(
      resolvedServer,
      credentialSignature
    );

    this.pendingConnections.set(
      key,
      promise
    );

    try {
      return await promise;
    } finally {
      this.pendingConnections.delete(key);
    }
  }

  /*
  -------------------------------------------------------
  CREATE CONNECTION
  -------------------------------------------------------
  */

  async createConnection(
    resolvedServer,
    credentialSignature
  ) {
    const key =
      resolvedServer._id.toString();

    const client = new SSHClient(
      resolvedServer
    );

    await client.connect();

    this.connections.set(key, {
      client,
      credentialSignature,
      createdAt: Date.now(),
      lastUsed: Date.now(),
      uses: 1,
    });

    return client;
  }

  /*
  -------------------------------------------------------
  RELEASE CONNECTION
  -------------------------------------------------------
  */

  release(serverId) {
    const key = serverId.toString();

    const connection =
      this.connections.get(key);

    if (!connection) {
      return;
    }

    connection.lastUsed = Date.now();
  }

  /*
  -------------------------------------------------------
  DISCONNECT
  -------------------------------------------------------
  */

  disconnect(serverId) {
    const key = serverId.toString();

    const connection =
      this.connections.get(key);

    if (!connection) {
      return false;
    }

    try {
      connection.client.disconnect();
    } catch {
      // Connection may already be closed.
    }

    this.connections.delete(key);

    return true;
  }

  /*
  -------------------------------------------------------
  DISCONNECT ALL
  -------------------------------------------------------
  */

  disconnectAll() {
    for (
      const [key, connection]
      of this.connections
    ) {
      try {
        connection.client.disconnect();
      } catch {
        // Connection may already be closed.
      }

      this.connections.delete(key);
    }
  }

  /*
  -------------------------------------------------------
  CLEANUP IDLE CONNECTIONS
  -------------------------------------------------------
  */

  cleanupIdleConnections() {
    const now = Date.now();

    for (
      const [key, connection]
      of this.connections
    ) {
      if (
        now - connection.lastUsed >
        SSH_CONSTANTS.IDLE_TIMEOUT
      ) {
        this.disconnect(key);
      }
    }
  }

  /*
  -------------------------------------------------------
  REMOVE OLDEST CONNECTION
  -------------------------------------------------------
  */

  removeOldestConnection() {
    let oldestKey = null;
    let oldestTime = Infinity;

    for (
      const [key, connection]
      of this.connections
    ) {
      if (
        connection.lastUsed < oldestTime
      ) {
        oldestTime =
          connection.lastUsed;

        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.disconnect(oldestKey);
    }
  }

  /*
  -------------------------------------------------------
  POOL STATS
  -------------------------------------------------------
  */

  getStats() {
    return {
      activeConnections:
        this.connections.size,

      pendingConnections:
        this.pendingConnections.size,

      maxConnections:
        SSH_CONSTANTS.MAX_CONNECTIONS,

      connections: [
        ...this.connections.entries(),
      ].map(
        ([id, connection]) => ({
          serverId: id,

          createdAt: new Date(
            connection.createdAt
          ),

          lastUsed: new Date(
            connection.lastUsed
          ),

          uses: connection.uses,
        })
      ),
    };
  }

  /*
  -------------------------------------------------------
  SHUTDOWN
  -------------------------------------------------------
  */

  registerShutdownHooks() {
    const shutdown = () => {
      console.log(
        "Closing SSH connections..."
      );

      clearInterval(
        this.cleanupInterval
      );

      this.disconnectAll();

      process.exit(0);
    };

    process.once(
      "SIGINT",
      shutdown
    );

    process.once(
      "SIGTERM",
      shutdown
    );

    process.once(
      "beforeExit",
      () => {
        clearInterval(
          this.cleanupInterval
        );

        this.disconnectAll();
      }
    );
  }
}

export default new SSHPool();