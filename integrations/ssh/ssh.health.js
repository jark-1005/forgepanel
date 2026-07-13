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
      const sshClient =
        connection.client.getClient();

      const healthy = await new Promise(
        (resolve) => {
          let settled = false;

          const finish = (result) => {
            if (settled) {
              return;
            }

            settled = true;
            resolve(result);
          };

          sshClient.exec(
            "echo OK",
            (error, stream) => {
              if (error) {
                finish(false);
                return;
              }

              let output = "";
              let hasError = false;

              stream.on("data", (data) => {
                output += data.toString();
              });

              stream.stderr.on(
                "data",
                () => {
                  hasError = true;
                }
              );

              stream.on("error", () => {
                finish(false);
              });

              stream.on("close", () => {
                if (hasError) {
                  finish(false);
                  return;
                }

                finish(
                  output.trim() === "OK"
                );
              });
            }
          );
        }
      );

      connection.healthy = healthy;

      return healthy;
    } catch {
      connection.healthy = false;

      return false;
    }
  }
}

export default new SSHHealth();