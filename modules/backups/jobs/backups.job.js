class BackupsJob {
  start() {
    setInterval(async () => {
      // Daily backup scheduler
    }, 1000 * 60 * 60 * 24);
  }
}

export default new BackupsJob();