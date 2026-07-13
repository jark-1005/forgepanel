/* -------------------------------------------------------
 * RUNTIME REGISTRY
 * ----------------------------------------------------- */

import AppError from "../../../utils/AppError.js";

class RuntimeRegistry {
  constructor() {
    this.adapters = new Map();
  }

  /* -------------------------------------------------------
   * REGISTER
   * ----------------------------------------------------- */

  register(adapter) {
    if (!adapter) {
      throw new AppError(
        "Runtime adapter is required.",
        500
      );
    }

    if (
      typeof adapter.getName !==
      "function"
    ) {
      throw new AppError(
        "Runtime adapter must implement getName().",
        500
      );
    }

    const name =
      String(
        adapter.getName()
      )
        .trim()
        .toLowerCase();

    if (!name) {
      throw new AppError(
        "Runtime adapter name is required.",
        500
      );
    }

    if (
      this.adapters.has(
        name
      )
    ) {
      throw new AppError(
        `Runtime adapter "${name}" already exists.`,
        500
      );
    }

    this.adapters.set(
      name,
      adapter
    );

    return adapter;
  }

  /* -------------------------------------------------------
   * RESOLVE
   * ----------------------------------------------------- */

  resolve(context) {
    if (!context) {
      throw new AppError(
        "Runtime context is required.",
        500
      );
    }

    const runtime =
      String(
        context.getRuntimeType?.() ??
          context.runtime?.type ??
          ""
      )
        .trim()
        .toLowerCase();

    if (!runtime) {
      throw new AppError(
        "Runtime type could not be resolved.",
        500
      );
    }

    const adapter =
      this.adapters.get(
        runtime
      );

    if (!adapter) {
      throw new AppError(
        `Runtime adapter "${runtime}" is not registered.`,
        500
      );
    }

    return adapter;
  }

  /* -------------------------------------------------------
   * EXISTS
   * ----------------------------------------------------- */

  has(name) {
    return this.adapters.has(
      String(name)
        .trim()
        .toLowerCase()
    );
  }

  /* -------------------------------------------------------
   * GET
   * ----------------------------------------------------- */

  get(name) {
    return this.adapters.get(
      String(name)
        .trim()
        .toLowerCase()
    );
  }

  /* -------------------------------------------------------
   * LIST
   * ----------------------------------------------------- */

  list() {
    return Array.from(
      this.adapters.keys()
    );
  }

  /* -------------------------------------------------------
   * COUNT
   * ----------------------------------------------------- */

  count() {
    return this.adapters.size;
  }

  /* -------------------------------------------------------
   * CLEAR
   * ----------------------------------------------------- */

  clear() {
    this.adapters.clear();
  }
}

const runtimeRegistry =
  new RuntimeRegistry();

export {
  RuntimeRegistry,
};

export default runtimeRegistry;