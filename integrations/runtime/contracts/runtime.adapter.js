/* -------------------------------------------------------
 * RUNTIME ADAPTER CONTRACT
 * ----------------------------------------------------- */

class RuntimeAdapter {
  /* -------------------------------------------------------
   * ADAPTER NAME
   * ----------------------------------------------------- */

  getName() {
    throw new Error(
      `${this.constructor.name} must implement getName().`
    );
  }

  /* -------------------------------------------------------
   * RUNTIME DETECTION
   * ----------------------------------------------------- */

  async detect(
    context
  ) {
    throw new Error(
      `${this.constructor.name} must implement detect().`
    );
  }

  /* -------------------------------------------------------
   * RUNTIME INSPECTION
   * ----------------------------------------------------- */

  async inspect(
    context
  ) {
    throw new Error(
      `${this.constructor.name} must implement inspect().`
    );
  }

  /* -------------------------------------------------------
   * START
   * ----------------------------------------------------- */

  async start(
    context
  ) {
    throw new Error(
      `${this.constructor.name} must implement start().`
    );
  }

  /* -------------------------------------------------------
   * STOP
   * ----------------------------------------------------- */

  async stop(
    context
  ) {
    throw new Error(
      `${this.constructor.name} must implement stop().`
    );
  }

  /* -------------------------------------------------------
   * RESTART
   * ----------------------------------------------------- */

  async restart(
    context
  ) {
    throw new Error(
      `${this.constructor.name} must implement restart().`
    );
  }

  /* -------------------------------------------------------
   * RELOAD
   * ----------------------------------------------------- */

  async reload(
    context
  ) {
    throw new Error(
      `${this.constructor.name} must implement reload().`
    );
  }

  /* -------------------------------------------------------
   * HEALTH
   * ----------------------------------------------------- */

  async health(
    context
  ) {
    throw new Error(
      `${this.constructor.name} must implement health().`
    );
  }

  /* -------------------------------------------------------
   * LOGS
   * ----------------------------------------------------- */

  async logs(
    context,
    options = {}
  ) {
    throw new Error(
      `${this.constructor.name} must implement logs().`
    );
  }
}

export {
  RuntimeAdapter,
};

export default RuntimeAdapter;