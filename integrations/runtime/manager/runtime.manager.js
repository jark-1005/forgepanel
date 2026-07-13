/* -------------------------------------------------------
 * RUNTIME MANAGER
 * ----------------------------------------------------- */

import runtimeRegistry from "../registry/runtime.registry.js";
import RuntimeContext from "../context/runtime.context.js";
import AppError from "../../../utils/AppError.js";

class RuntimeManager {
  /* -------------------------------------------------------
   * CREATE CONTEXT
   * ----------------------------------------------------- */

  createContext(payload = {}) {
    return new RuntimeContext(payload);
  }

  /* -------------------------------------------------------
   * RESOLVE ADAPTER
   * ----------------------------------------------------- */

  resolve(context) {
    if (!(context instanceof RuntimeContext)) {
      throw new AppError(
        "RuntimeManager requires a RuntimeContext instance.",
        500
      );
    }

    return runtimeRegistry.resolve(context);
  }

  /* -------------------------------------------------------
   * INSPECT
   * ----------------------------------------------------- */

  async inspect(context) {
    const adapter =
      this.resolve(context);

    return adapter.inspect(
      context
    );
  }

  /* -------------------------------------------------------
   * START
   * ----------------------------------------------------- */

  async start(context) {
    const adapter =
      this.resolve(context);

    return adapter.start(
      context
    );
  }

  /* -------------------------------------------------------
   * STOP
   * ----------------------------------------------------- */

  async stop(context) {
    const adapter =
      this.resolve(context);

    return adapter.stop(
      context
    );
  }

  /* -------------------------------------------------------
   * RESTART
   * ----------------------------------------------------- */

  async restart(context) {
    const adapter =
      this.resolve(context);

    return adapter.restart(
      context
    );
  }

  /* -------------------------------------------------------
   * RELOAD
   * ----------------------------------------------------- */

  async reload(context) {
    const adapter =
      this.resolve(context);

    return adapter.reload(
      context
    );
  }

  /* -------------------------------------------------------
   * HEALTH
   * ----------------------------------------------------- */

  async health(context) {
    const adapter =
      this.resolve(context);

    return adapter.health(
      context
    );
  }

  /* -------------------------------------------------------
   * LOGS
   * ----------------------------------------------------- */

  async logs(
    context,
    options = {}
  ) {
    const adapter =
      this.resolve(context);

    return adapter.logs(
      context,
      options
    );
  }

  /* -------------------------------------------------------
   * CAPABILITIES
   * ----------------------------------------------------- */

  capabilities(context) {
    const adapter =
      this.resolve(context);

    return {
      adapter:
        adapter.getName(),

      inspect:
        typeof adapter.inspect ===
        "function",

      start:
        typeof adapter.start ===
        "function",

      stop:
        typeof adapter.stop ===
        "function",

      restart:
        typeof adapter.restart ===
        "function",

      reload:
        typeof adapter.reload ===
        "function",

      health:
        typeof adapter.health ===
        "function",

      logs:
        typeof adapter.logs ===
        "function",
    };
  }
}

const runtimeManager =
  new RuntimeManager();

export {
  RuntimeManager,
};

export default runtimeManager;