import monitoringService from "../services/monitoring.service.js";
import serverRepository from "../../servers/repositories/server.repository.js";

class MonitoringJob {
  constructor() {
    this.interval = null;
  }

  start() {
    if (this.interval) {
      return;
    }

    console.log(
      "📊 Monitoring Scheduler Started"
    );

    this.interval = setInterval(
      async () => {
        try {
          const servers =
            await serverRepository.findAll({
              isActive: true,
            });

          for (const server of servers) {
            try {
              await monitoringService.snapshot(
                server._id
              );
            } catch (error) {
              console.error(
                `Monitoring failed for ${server.name}`,
                error.message
              );
            }
          }
        } catch (error) {
          console.error(error);
        }
      },
      60000 // 1 minute
    );
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }
}

export default new MonitoringJob();