class SSHExecutor {
  constructor(client) {
    this.client = client;
  }

  async execute(command) {
    return new Promise((resolve, reject) => {
      this.client.exec(command, (err, stream) => {
        if (err) {
          return reject(err);
        }

        let stdout = "";
        let stderr = "";
        let exitCode = 0;

        stream
          .on("close", (code) => {
            exitCode = code;

            resolve({
              success: code === 0,
              exitCode,
              stdout: stdout.trim(),
              stderr: stderr.trim(),
            });
          })
          .on("data", (data) => {
            stdout += data.toString();
          });

        stream.stderr.on("data", (data) => {
          stderr += data.toString();
        });
      });
    });
  }
}

export default SSHExecutor;