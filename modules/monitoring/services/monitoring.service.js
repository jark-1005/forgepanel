import serverRepository from "../../servers/repositories/server.repository.js";
import monitoringRepository from "../repositories/monitoring.repository.js";

import sshManager from "../../../integrations/ssh/ssh.manager.js";

import AppError from "../../../utils/AppError.js";
import parser from "../helpers/monitoring.parser.js";

class MonitoringService {
  /**
   * Get live server metrics
   */
 async collect(serverId) {
  const server =
    await serverRepository
      .findByIdWithCredentials(
        serverId
      );

  if (!server) {
    throw new AppError(
      "Server not found.",
      404
    );
  }

  const [
    cpu,
    memory,
    disk,
    network,
    uptime,
  ] =
    await Promise.all([
      sshManager.execute(
        server,
        "top -bn1"
      ),

      sshManager.execute(
        server,
        "free -m"
      ),

      sshManager.execute(
        server,
        "df -h /"
      ),

      sshManager.execute(
        server,
        "cat /proc/net/dev"
      ),

      sshManager.execute(
        server,
        "cat /proc/uptime"
      ),
    ]);

  return {
    cpu:
      parser.parseCPU(
        cpu.stdout
      ),

    ...parser.parseMemory(
      memory.stdout
    ),

    ...parser.parseSwap(
      memory.stdout
    ),

    ...parser.parseDisk(
      disk.stdout
    ),

    ...parser.parseNetwork(
      network.stdout
    ),

    uptime:
      parser.parseUptime(
        uptime.stdout
      ),
  };
}

  /**
   * Save monitoring snapshot
   */
  async snapshot(serverId) {
    const metrics =
      await this.collect(serverId);

    return monitoringRepository.create({
      server: serverId,

      ...metrics,
    });
  }

  /**
   * Latest metrics
   */
  async latest(serverId) {
    return monitoringRepository.findLatest(
      serverId
    );
  }

  /**
   * History
   */
  async history(serverId, limit) {
    return monitoringRepository.findHistory(
      serverId,
      limit
    );
  }
}

export default new MonitoringService();