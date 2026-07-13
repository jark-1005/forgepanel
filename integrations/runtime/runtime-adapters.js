/* -------------------------------------------------------
 * RUNTIME ADAPTER REGISTRATION
 * ----------------------------------------------------- */

import runtimeRegistry from "./registry/runtime.registry.js";

/*
 * Runtime adapters.
 *
 * During Phase 4R only PM2 is registered.
 * Future phases will add:
 *
 *  - Static Runtime Adapter
 *  - Systemd Runtime Adapter
 *  - Docker Runtime Adapter
 *  - Kubernetes Runtime Adapter
 */

import pm2RuntimeAdapter from "./adapters/pm2/pm2.runtime.adapter.js";

class RuntimeAdapters {
  constructor() {
    this.initialized = false;
  }

  /* -------------------------------------------------------
   * INITIALIZE
   * ----------------------------------------------------- */

  initialize() {
    if (this.initialized) {
      return runtimeRegistry;
    }

    runtimeRegistry.register(
      pm2RuntimeAdapter
    );

    this.initialized = true;

    return runtimeRegistry;
  }

  /* -------------------------------------------------------
   * REGISTRY
   * ----------------------------------------------------- */

  registry() {
    return runtimeRegistry;
  }

  /* -------------------------------------------------------
   * LIST
   * ----------------------------------------------------- */

  list() {
    return runtimeRegistry.list();
  }
}

const runtimeAdapters =
  new RuntimeAdapters();

export {
  RuntimeAdapters,
};

export default runtimeAdapters;