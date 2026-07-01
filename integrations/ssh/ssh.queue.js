class SSHQueue {
  constructor() {
    this.queues = new Map();
  }

  async execute(serverKey, task) {
    const previous =
      this.queues.get(serverKey) ||
      Promise.resolve();

    const current = previous
      .then(() => task())
      .finally(() => {
        if (this.queues.get(serverKey) === current) {
          this.queues.delete(serverKey);
        }
      });

    this.queues.set(serverKey, current);

    return current;
  }

  size() {
    return this.queues.size;
  }

  clear() {
    this.queues.clear();
  }
}

export default new SSHQueue();