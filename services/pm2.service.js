// pm2.service.js

import serverRepository from "../../servers/repositories/server.repository.js";
import sshPool from "../../../integrations/ssh/ssh.pool.js";
import AppError from "../../../utils/AppError.js";
import constants from "../constants/pm2.constants.js";
import helpers from "../helpers/pm2.helpers.js";
import pm2Repository from "../repositories/pm2.repository.js";
import pm2Events, { PM2_EVENTS } from "../events/pm2.events.js";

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

    const result = await ssh.exec(constants.COMMANDS.LIST);

    if (!result.success) {
      throw new AppError(result.stderr || "Unable to fetch PM2 processes.", 500);
    }

    return helpers.parseProcessList(result.stdout);
  }

  async describe(serverId, appName) {
    if (!helpers.isValidAppName(appName)) {
      throw new AppError("Invalid appName.", 400);
    }

    const { ssh } = await this.getSSH(serverId);

    return ssh.exec(constants.COMMANDS.DESCRIBE(appName));
  }

  /**
   * Runs a PM2 action (start/stop/restart/...), records it in the audit
   * log, and emits a real-time event on success.
   */
  async _runAction(serverId, appName, action, command, successEvent) {
    if (!helpers.isValidAppName(appName)) {
      throw new AppError("Invalid appName.", 400);
    }

    const { ssh } = await this.getSSH(serverId);
    const result = await ssh.exec(command);

    await pm2Repository.logAction({
      serverId,
      appName,
      action,
      status: result.success ? "success" : "failed",
      meta: { stderr: result.stderr },
    });

    if (!result.success) {
      throw new AppError(result.stderr || `Failed to ${action} ${appName}.`, 500);
    }

    pm2Events.emit(successEvent, { serverId, appName });

    return result;
  }

  restart(serverId, appName) {
    return this._runAction(
      serverId,
      appName,
      "restart",
      constants.COMMANDS.RESTART(appName),
      PM2_EVENTS.APP_RESTARTED
    );
  }

  start(serverId, appName) {
    return this._runAction(
      serverId,
      appName,
      "start",
      constants.COMMANDS.START(appName),
      PM2_EVENTS.APP_STARTED
    );
  }

  stop(serverId, appName) {
    return this._runAction(
      serverId,
      appName,
      "stop",
      constants.COMMANDS.STOP(appName),
      PM2_EVENTS.APP_STOPPED
    );
  }

  delete(serverId, appName) {
    return this._runAction(
      serverId,
      appName,
      "delete",
      constants.COMMANDS.DELETE(appName),
      PM2_EVENTS.APP_DELETED
    );
  }

  reload(serverId, appName) {
    return this._runAction(
      serverId,
      appName,
      "reload",
      constants.COMMANDS.RELOAD(appName),
      PM2_EVENTS.APP_RELOADED
    );
  }

  async logs(serverId, appName, lines = constants.DEFAULT_LOG_LINES) {
    if (!helpers.isValidAppName(appName)) {
      throw new AppError("Invalid appName.", 400);
    }

    const safeLines = Number.isInteger(Number(lines)) ? Number(lines) : constants.DEFAULT_LOG_LINES;
    const { ssh } = await this.getSSH(serverId);

    return ssh.exec(constants.COMMANDS.LOGS(appName, safeLines));
  }

  flushLogs(serverId, appName) {
    return this._runAction(
      serverId,
      appName,
      "flush_logs",
      constants.COMMANDS.FLUSH(appName),
      PM2_EVENTS.LOGS_FLUSHED
    );
  }

  async save(serverId) {
    const { ssh } = await this.getSSH(serverId);
    const result = await ssh.exec(constants.COMMANDS.SAVE);

    pm2Events.emit(PM2_EVENTS.STATE_SAVED, { serverId });

    return result;
  }
}

export default new PM2Service();
