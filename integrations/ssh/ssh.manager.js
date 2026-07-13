import sshPool from "./ssh.pool.js";

class SSHManager {
  /*
  -------------------------------------------------------
  TEST CONNECTION
  -------------------------------------------------------
  */

  async testConnection(server) {
    let client = null;

    try {
      client = await sshPool.get(server);

      const result = await client.exec(
        "echo ForgePanel Connected"
      );

      return {
        success: result.success,

        message: result.success
          ? "SSH connection successful."
          : "SSH connection test failed.",

        output: result.stdout,

        error: result.stderr,
      };
    } catch (error) {
      return {
        success: false,
        message: error.message,
      };
    } finally {
      if (client) {
        sshPool.release(server._id);
      }
    }
  }

  /*
  -------------------------------------------------------
  EXECUTE COMMAND
  -------------------------------------------------------
  */

  async execute(server, command) {
    const client =
      await sshPool.get(server);

    try {
      return await client.exec(command);
    } finally {
      sshPool.release(server._id);
    }
  }

  /*
  -------------------------------------------------------
  EXECUTE MULTIPLE COMMANDS
  -------------------------------------------------------
  */

  async executeMany(server, commands) {
    const client =
      await sshPool.get(server);

    try {
      return await client.execMany(
        commands
      );
    } finally {
      sshPool.release(server._id);
    }
  }

  /*
  -------------------------------------------------------
  EXECUTE STREAM
  -------------------------------------------------------
  */

  async executeStream(
    server,
    command,
    handlers = {}
  ) {
    const client =
      await sshPool.get(server);

    try {
      return await client.execStream(
        command,
        handlers
      );
    } finally {
      sshPool.release(server._id);
    }
  }

  /*
  -------------------------------------------------------
  UPLOAD
  -------------------------------------------------------
  */

  async upload(
    server,
    localPath,
    remotePath,
    onProgress = () => {}
  ) {
    const client =
      await sshPool.get(server);

    try {
      return await client.upload(
        localPath,
        remotePath,
        onProgress
      );
    } finally {
      sshPool.release(server._id);
    }
  }

  /*
  -------------------------------------------------------
  DOWNLOAD
  -------------------------------------------------------
  */

  async download(
    server,
    remotePath,
    localPath,
    onProgress = () => {}
  ) {
    const client =
      await sshPool.get(server);

    try {
      return await client.download(
        remotePath,
        localPath,
        onProgress
      );
    } finally {
      sshPool.release(server._id);
    }
  }

  /*
  -------------------------------------------------------
  INTERACTIVE SHELL
  -------------------------------------------------------
  */

  async shell(server, options = {}) {
    const client =
      await sshPool.get(server);

    try {
      const stream =
        await client.shell(options);

      let released = false;

      const release = () => {
        if (released) {
          return;
        }

        released = true;

        sshPool.release(server._id);
      };

      stream.once("close", release);
      stream.once("end", release);
      stream.once("error", release);

      return stream;
    } catch (error) {
      sshPool.release(server._id);

      throw error;
    }
  }

  /*
  -------------------------------------------------------
  DISCONNECT
  -------------------------------------------------------
  */

  disconnect(serverId) {
    return sshPool.disconnect(
      serverId
    );
  }

  /*
  -------------------------------------------------------
  DISCONNECT ALL
  -------------------------------------------------------
  */

  disconnectAll() {
    return sshPool.disconnectAll();
  }

  /*
  -------------------------------------------------------
  POOL STATS
  -------------------------------------------------------
  */

  getPoolStats() {
    return sshPool.getStats();
  }
}

export default new SSHManager();