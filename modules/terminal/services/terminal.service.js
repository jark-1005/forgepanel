import serverRepository from "../../servers/repositories/server.repository.js";
import sshPool from "../../../integrations/ssh/ssh.pool.js";
import AppError from "../../../utils/AppError.js";

class TerminalService {
  constructor() {
    this.sessions = new Map();
  }

  async connect(serverId, sessionId) {
    const server = await serverRepository.findById(serverId);

    if (!server) {
      throw new AppError("Server not found.", 404);
    }

    const ssh = await sshPool.get(server);

    const shell = await ssh.shell();

    this.sessions.set(sessionId, {
      ssh,
      shell,
      serverId,
      createdAt: new Date(),
    });

    return shell;
  }

  get(sessionId) {
    return this.sessions.get(sessionId);
  }

  async write(sessionId, data) {
    const session = this.get(sessionId);

    if (!session) {
      throw new AppError("Terminal session not found.", 404);
    }

    session.shell.write(data);
  }

  async resize(sessionId, cols, rows) {
    const session = this.get(sessionId);

    if (!session) {
      throw new AppError("Terminal session not found.", 404);
    }

    if (typeof session.shell.setWindow === "function") {
      session.shell.setWindow(rows, cols, 0, 0);
    }
  }

  disconnect(sessionId) {
    const session = this.get(sessionId);

    if (!session) return;

    session.shell.end();

    session.ssh.disconnect();

    this.sessions.delete(sessionId);
  }
}

export default new TerminalService();