import SSHClient from "./ssh.client.js";
import SSH_CONSTANTS from "../utils/ssh.constants.js";
    import sshHealth from "./ssh.health.js";
class SSHPool {
  constructor() {
    this.connections = new Map();
    this.pendingConnections = new Map();

    this.cleanupInterval = setInterval(() => {
      this.cleanupIdleConnections();
    }, 60 * 1000);

    this.registerShutdownHooks();
  }

  async get(server) {
    const key = server._id.toString();

    // Existing healthy connection
    if (this.connections.has(key)) {
      const connection = this.connections.get(key);



const healthy = await sshHealth.check(
  connection.client
);

if (healthy) {
  connection.lastUsed = Date.now();
  connection.uses++;
  return connection.client;
}

this.disconnect(key);

      this.connections.delete(key);
    }

    // Prevent duplicate simultaneous connects
    if (this.pendingConnections.has(key)) {
      return this.pendingConnections.get(key);
    }

    // Pool full?
    if (
      this.connections.size >=
      SSH_CONSTANTS.MAX_CONNECTIONS
    ) {
      this.removeOldestConnection();
    }

    const promise = this.createConnection(server);

    this.pendingConnections.set(key, promise);

    try {
      const client = await promise;
      return client;
    } finally {
      this.pendingConnections.delete(key);
    }
  }

  async createConnection(server) {
    const key = server._id.toString();

    const client = new SSHClient(server);

    await client.connect();

    this.connections.set(key, {
      client,
      createdAt: Date.now(),
      lastUsed: Date.now(),
      uses: 1,
    });

    return client;
  }

  release(serverId) {
    const key = serverId.toString();

    if (!this.connections.has(key)) {
      return;
    }

    this.connections.get(key).lastUsed =
      Date.now();
  }

  disconnect(serverId) {
    const key = serverId.toString();

    if (!this.connections.has(key)) {
      return false;
    }

    const connection =
      this.connections.get(key);

    try {
      connection.client.disconnect();
    } catch (e) {}

    this.connections.delete(key);

    return true;
  }

  disconnectAll() {
    for (const [key, connection] of this.connections) {
      try {
        connection.client.disconnect();
      } catch (e) {}

      this.connections.delete(key);
    }
  }

  cleanupIdleConnections() {
    const now = Date.now();

    for (const [key, connection] of this.connections) {
      if (
        now - connection.lastUsed >
        SSH_CONSTANTS.IDLE_TIMEOUT
      ) {
        try {
          connection.client.disconnect();
        } catch (e) {}

        this.connections.delete(key);
      }
    }
  }

  removeOldestConnection() {
    let oldestKey = null;
    let oldestTime = Infinity;

    for (const [key, connection] of this.connections) {
      if (connection.lastUsed < oldestTime) {
        oldestTime = connection.lastUsed;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.disconnect(oldestKey);
    }
  }

  getStats() {
    return {
      activeConnections: this.connections.size,
      pendingConnections: this.pendingConnections.size,
      maxConnections:
        SSH_CONSTANTS.MAX_CONNECTIONS,
      connections: [...this.connections.entries()].map(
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

  registerShutdownHooks() {
    const shutdown = () => {
      console.log(
        "Closing SSH connections..."
      );

      clearInterval(this.cleanupInterval);

      this.disconnectAll();

      process.exit(0);
    };

    process.once("SIGINT", shutdown);

    process.once("SIGTERM", shutdown);

    process.once("beforeExit", () => {
      clearInterval(this.cleanupInterval);
      this.disconnectAll();
    });
  }
}

export default new SSHPool();