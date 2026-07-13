class BackupsQueue {
  constructor() {
    this.queue = [];
    this.running = false;
  }

  async add(job) {
    this.queue.push(job);

    if (!this.running) {
      this.process();
    }
  }

  async process() {
    this.running = true;

    while (this.queue.length) {
      const job = this.queue.shift();

      try {
        await job.handler();
      } catch (error) {
        console.error(error);
      }
    }

    this.running = false;
  }
}

export default new BackupsQueue();