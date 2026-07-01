import SSHClient from "./ssh.client.js";
import SSHExecutor from "./ssh.executor.js";

class SSHManager {
  async testConnection(server) {
    const client = new SSHClient(server);

    try {
      await client.connect();

      client.disconnect();

      return {
        success: true,
        message: "Connection successful",
      };
    } catch (error) {
      return {
        success: false,
        message: error.message,
      };
    }
  }

  async execute(server, command) {
    const client = new SSHClient(server);

    try {
      await client.connect();

      const executor = new SSHExecutor(
        client.getConnection()
      );

      const result =
        await executor.execute(command);

      client.disconnect();

      return result;
    } catch (error) {
      client.disconnect();

      throw error;
    }
  }
}

export default new SSHManager();