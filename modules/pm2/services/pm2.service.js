import serverRepository from "../../servers/repositories/server.repository.js";
import sshPool from "../../../integrations/ssh/ssh.pool.js";
import AppError from "../../../utils/AppError.js";

class PM2Service {
  async getSSH(serverId) {
    const server = await serverRepository.findById(serverId);

    if (!server) {
      throw new AppError("Server not found.", 404);
    }

    const ssh = await sshPool.get(server);

    return { server, ssh };
  }

  async list(serverId) {
    const { ssh } = await this.getSSH(serverId);

    const result = await ssh.exec("pm2 jlist");

    if (!result.success) {
      throw new AppError(result.stderr || "Unable to fetch PM2 processes.", 500);
    }

    return JSON.parse(result.stdout);
  }

  async describe(serverId, appName) {
    const { ssh } = await this.getSSH(serverId);

    return ssh.exec(`pm2 describe ${appName}`);
  }

  async restart(serverId, appName) {
    const { ssh } = await this.getSSH(serverId);

    return ssh.exec(`pm2 restart ${appName}`);
  }

  async start(serverId, appName) {
    const { ssh } = await this.getSSH(serverId);

    return ssh.exec(`pm2 start ${appName}`);
  }

  async stop(serverId, appName) {
    const { ssh } = await this.getSSH(serverId);

    return ssh.exec(`pm2 stop ${appName}`);
  }

  async delete(serverId, appName) {
    const { ssh } = await this.getSSH(serverId);

    return ssh.exec(`pm2 delete ${appName}`);
  }

  async logs(serverId, appName, lines = 200) {
    const { ssh } = await this.getSSH(serverId);

    return ssh.exec(
      `pm2 logs ${appName} --lines ${lines} --nostream`
    );
  }

  async flushLogs(serverId, appName) {
    const { ssh } = await this.getSSH(serverId);

    return ssh.exec(`pm2 flush ${appName}`);
  }

  async reload(serverId, appName) {
    const { ssh } = await this.getSSH(serverId);

    return ssh.exec(`pm2 reload ${appName}`);
  }

  async save(serverId) {
    const { ssh } = await this.getSSH(serverId);

    return ssh.exec("pm2 save");
  }
}

export default new PM2Service();