import backupRepository from "../repositories/backups.repository.js";

class BackupsCleanup {
  start() {
    setInterval(async () => {
      // Delete expired backups
    }, 1000 * 60 * 60 * 24);
  }
}

export default new BackupsCleanup();