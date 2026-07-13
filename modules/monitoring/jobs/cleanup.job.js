import monitoringRepository from "../repositories/monitoring.repository.js";

class MonitoringCleanupJob {
  constructor() {
    this.interval = null;
  }

  start() {
    this.interval = setInterval(
      async () => {
        const date = new Date();

        date.setDate(
          date.getDate() - 30
        );

        await monitoringRepository.deleteOlderThan(
          date
        );
      },
      86400000 // 24 Hours
    );
  }
}

export default new MonitoringCleanupJob();