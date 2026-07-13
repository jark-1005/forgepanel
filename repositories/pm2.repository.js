// pm2.repository.js

/**
 * Persists a history of PM2 actions (start/stop/restart/etc) per server/app.
 *
 * Expects an optional Mongoose-style model at ../models/pm2Action.model.js
 * exposing `create` and `find`. If that model doesn't exist in your app yet,
 * this repository transparently falls back to an in-memory store so the
 * module keeps working (e.g. in tests or before the model is added).
 */

let PM2Action = null;

try {
  ({ default: PM2Action } = await import("../models/pm2Action.model.js"));
} catch {
  PM2Action = null;
}

const memoryStore = [];

class PM2Repository {
  async logAction({ serverId, appName, action, status, meta = {} }) {
    const entry = { serverId, appName, action, status, meta, createdAt: new Date() };

    if (PM2Action) {
      return PM2Action.create(entry);
    }

    memoryStore.push(entry);
    return entry;
  }

  async getHistory(serverId, appName, limit = 50) {
    if (PM2Action) {
      return PM2Action.find({ serverId, ...(appName ? { appName } : {}) })
        .sort({ createdAt: -1 })
        .limit(limit);
    }

    return memoryStore
      .filter((e) => e.serverId === serverId && (!appName || e.appName === appName))
      .slice(-limit)
      .reverse();
  }
}

export default new PM2Repository();
