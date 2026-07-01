class SSHMetrics {
  constructor() {
    this.reset();
  }

  reset() {
    this.data = {
      totalConnections: 0,
      activeConnections: 0,
      closedConnections: 0,
      totalCommands: 0,
      failedCommands: 0,
      reconnects: 0,
      uploads: 0,
      downloads: 0,
      shells: 0,
      startedAt: new Date(),
    };
  }

  increment(key, amount = 1) {
    if (this.data[key] !== undefined) {
      this.data[key] += amount;
    }
  }

  set(key, value) {
    this.data[key] = value;
  }

  snapshot() {
    return {
      ...this.data,
      uptime:
        Date.now() -
        this.data.startedAt.getTime(),
    };
  }
}

export default new SSHMetrics();