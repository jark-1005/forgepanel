import SSH_CONSTANTS from "./ssh.constants.js";

class SSHExecutor {
  constructor(client) {
    this.client = client;
  }

  /*
  -------------------------------------------------------
  EXECUTE COMMAND
  -------------------------------------------------------
  */

  async execute(command) {
    const startedAt = Date.now();

    return new Promise((resolve, reject) => {
      let settled = false;
      let stream = null;

      const cleanup = () => {
        clearTimeout(timeout);
      };

      const fail = (error) => {
        if (settled) {
          return;
        }

        settled = true;

        cleanup();

        reject(error);
      };

      const timeout = setTimeout(() => {
        if (settled) {
          return;
        }

        if (stream) {
          try {
            stream.close();
          } catch {
            // Stream may already be closed.
          }
        }

        const error = new Error(
          `SSH command timed out after ${SSH_CONSTANTS.COMMAND_TIMEOUT}ms.`
        );

        error.code = "SSH_COMMAND_TIMEOUT";

        fail(error);
      }, SSH_CONSTANTS.COMMAND_TIMEOUT);

      this.client.exec(
        command,
        (error, commandStream) => {
          if (error) {
            fail(error);
            return;
          }

          stream = commandStream;

          let stdout = "";
          let stderr = "";

          stream.on("data", (data) => {
            stdout += data.toString();
          });

          stream.stderr.on(
            "data",
            (data) => {
              stderr += data.toString();
            }
          );

          stream.on("error", fail);

          stream.on("close", (code) => {
            if (settled) {
              return;
            }

            settled = true;

            cleanup();

            resolve({
              success: code === 0,

              code,

              stdout: stdout.trim(),

              stderr: stderr.trim(),

              command,

              duration:
                Date.now() - startedAt,

              timestamp: new Date(),
            });
          });
        }
      );
    });
  }

  /*
  -------------------------------------------------------
  EXECUTE STREAM
  -------------------------------------------------------
  */

  async executeStream(
    command,
    handlers = {}
  ) {
    const startedAt = Date.now();

    return new Promise((resolve, reject) => {
      let settled = false;
      let stream = null;

      const cleanup = () => {
        clearTimeout(timeout);
      };

      const fail = (error) => {
        if (settled) {
          return;
        }

        settled = true;

        cleanup();

        try {
          handlers.onError?.(error);
        } catch {
          // Handler errors must not hide SSH error.
        }

        reject(error);
      };

      const timeout = setTimeout(() => {
        if (settled) {
          return;
        }

        if (stream) {
          try {
            stream.close();
          } catch {
            // Stream may already be closed.
          }
        }

        const error = new Error(
          `SSH command timed out after ${SSH_CONSTANTS.COMMAND_TIMEOUT}ms.`
        );

        error.code = "SSH_COMMAND_TIMEOUT";

        fail(error);
      }, SSH_CONSTANTS.COMMAND_TIMEOUT);

      this.client.exec(
        command,
        (error, commandStream) => {
          if (error) {
            fail(error);
            return;
          }

          stream = commandStream;

          let stdout = "";
          let stderr = "";

          stream.on("data", (data) => {
            const chunk =
              data.toString();

            stdout += chunk;

            try {
              handlers.onStdout?.(
                chunk
              );
            } catch {
              // Consumer handler must not
              // crash SSH execution.
            }
          });

          stream.stderr.on(
            "data",
            (data) => {
              const chunk =
                data.toString();

              stderr += chunk;

              try {
                handlers.onStderr?.(
                  chunk
                );
              } catch {
                // Consumer handler must not
                // crash SSH execution.
              }
            }
          );

          stream.on("error", fail);

          stream.on("close", (code) => {
            if (settled) {
              return;
            }

            settled = true;

            cleanup();

            const result = {
              success: code === 0,

              code,

              stdout,

              stderr,

              command,

              duration:
                Date.now() - startedAt,

              timestamp: new Date(),
            };

            try {
              handlers.onClose?.(
                result
              );
            } catch {
              // Result remains valid even if
              // consumer callback fails.
            }

            resolve(result);
          });
        }
      );
    });
  }
async openStream(
  command,
  handlers = {}
) {
  return new Promise((resolve, reject) => {
    this.client.exec(
      command,
      (error, stream) => {
        if (error) {
          reject(error);
          return;
        }

        stream.on("data", (data) => {
          handlers.onStdout?.(
            data.toString()
          );
        });

        stream.stderr.on(
          "data",
          (data) => {
            handlers.onStderr?.(
              data.toString()
            );
          }
        );

        stream.on("error", (error) => {
          handlers.onError?.(error);
        });

        stream.on("close", (code) => {
          handlers.onClose?.({
            code,
            success: code === 0,
          });
        });

        resolve(stream);
      }
    );
  });
}
  /*
  -------------------------------------------------------
  EXECUTE MANY
  -------------------------------------------------------
  */

  async executeMany(commands) {
    if (!Array.isArray(commands)) {
      throw new TypeError(
        "Commands must be an array."
      );
    }

    const results = [];

    for (const command of commands) {
      const result =
        await this.execute(command);

      results.push(result);

      if (!result.success) {
        break;
      }
    }

    return results;
  }
}

export default SSHExecutor;