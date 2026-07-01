import SSH_CONSTANTS from "./ssh.constants.js";

class SSHHealth {
  async check(connection) {
    const now = Date.now();

    if (
      connection.lastHealthCheck &&
      now - connection.lastHealthCheck <
        SSH_CONSTANTS.HEALTH_CACHE_TIME
    ) {
      return connection.healthy;
    }

    connection.lastHealthCheck = now;

    try {
      const client = connection.client.getClient();

      const healthy = await new Promise((resolve) => {
        client.exec("echo OK", (err, stream) => {
          if (err) return resolve(false);

          let output = "";

          stream.on("data", (data) => {
            output += data.toString();
          });

          stream.on("close", () => {
            resolve(output.trim() === "OK");
          });

          stream.stderr.on("data", () => {
            resolve(false);
          });
        });
      });

      connection.healthy = healthy;

      return healthy;
    } catch {
      connection.healthy = false;
      return false;
    }
  }
}

export default new SSHHealth();