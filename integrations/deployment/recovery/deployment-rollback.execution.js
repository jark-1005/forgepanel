/* -------------------------------------------------------
 * DEPLOYMENT ROLLBACK EXECUTION
 * ----------------------------------------------------- */

class DeploymentRollbackExecution {
  constructor({
    strategy = null,
  } = {}) {
    this.operation =
      "rollback";

    this.strategy =
      strategy;

    this.status =
      "pending";

    this.startedAt =
      null;

    this.finishedAt =
      null;

    this.durationMs =
      0;

    this.steps =
      [];

    this.recovery = {
      attempted:
        false,

      successful:
        false,

      error:
        null,

      startedAt:
        null,

      finishedAt:
        null,

      durationMs:
        0,
    };
  }

  /* -------------------------------------------------------
   * START EXECUTION
   * ----------------------------------------------------- */

  start() {
    if (
      this.status !==
      "pending"
    ) {
      throw new Error(
        "Rollback execution can only be started from pending status."
      );
    }

    this.status =
      "running";

    this.startedAt =
      new Date();

    return this;
  }

  /* -------------------------------------------------------
   * ADD STEP
   * ----------------------------------------------------- */

  addStep({
    name,
    status,
    startedAt = null,
    finishedAt = null,
    durationMs = 0,
    result = undefined,
    error = undefined,
  }) {
    const normalizedName =
      String(
        name ?? ""
      )
        .trim()
        .toUpperCase();

    if (!normalizedName) {
      throw new TypeError(
        "Rollback execution step requires a name."
      );
    }

    const normalizedStatus =
      String(
        status ?? ""
      )
        .trim()
        .toLowerCase();

    if (
      ![
        "pending",
        "running",
        "success",
        "failed",
        "skipped",
      ].includes(
        normalizedStatus
      )
    ) {
      throw new TypeError(
        `Invalid rollback execution step status "${normalizedStatus}".`
      );
    }

    const step = {
      name:
        normalizedName,

      status:
        normalizedStatus,

      startedAt,

      finishedAt,

      durationMs:
        Number.isFinite(
          durationMs
        )
          ? durationMs
          : 0,
    };

    if (
      result !==
      undefined
    ) {
      step.result =
        result;
    }

    if (
      error !==
      undefined
    ) {
      step.error =
        error;
    }

    this.steps.push(
      step
    );

    return step;
  }

  /* -------------------------------------------------------
   * MARK SUCCESS
   * ----------------------------------------------------- */

  markSuccess() {
    if (
      this.status !==
      "running"
    ) {
      throw new Error(
        "Rollback execution can only succeed from running status."
      );
    }

    this.status =
      "success";

    this.finish();

    return this;
  }

  /* -------------------------------------------------------
   * MARK FAILED
   * ----------------------------------------------------- */

  markFailed() {
    if (
      this.status !==
      "running"
    ) {
      throw new Error(
        "Rollback execution can only fail from running status."
      );
    }

    this.status =
      "failed";

    this.finish();

    return this;
  }

  /* -------------------------------------------------------
   * START RECOVERY
   * ----------------------------------------------------- */

/* -------------------------------------------------------
 * MARK RECOVERY ATTEMPTED
 * ----------------------------------------------------- */

markRecoveryAttempted() {
  if (
    this.recovery.attempted
  ) {
    throw new Error(
      "Rollback recovery has already been attempted."
    );
  }

  this.recovery.attempted =
    true;

  this.recovery.successful =
    false;

  this.recovery.error =
    null;

  this.recovery.startedAt =
    new Date();

  this.recovery.finishedAt =
    null;

  this.recovery.durationMs =
    0;

  return this;
}

  /* -------------------------------------------------------
   * MARK RECOVERY SUCCESS
   * ----------------------------------------------------- */

  markRecoverySuccess() {
    if (
      !this.recovery.attempted ||
      !this.recovery.startedAt
    ) {
      throw new Error(
        "Rollback recovery must be started before it can succeed."
      );
    }

    this.recovery.successful =
      true;

    this.recovery.error =
      null;

    this.finishRecovery();

    return this;
  }

  /* -------------------------------------------------------
   * MARK RECOVERY FAILED
   * ----------------------------------------------------- */

  markRecoveryFailed(
    error
  ) {
    if (
      !this.recovery.attempted ||
      !this.recovery.startedAt
    ) {
      throw new Error(
        "Rollback recovery must be started before it can fail."
      );
    }

    this.recovery.successful =
      false;

    this.recovery.error =
      this.serializeError(
        error
      );

    this.finishRecovery();

    return this;
  }

  /* -------------------------------------------------------
   * FINISH EXECUTION
   * ----------------------------------------------------- */

  finish() {
    this.finishedAt =
      new Date();

    this.durationMs =
      this.calculateDuration(
        this.startedAt,
        this.finishedAt
      );

    return this;
  }

  /* -------------------------------------------------------
   * FINISH RECOVERY
   * ----------------------------------------------------- */

  finishRecovery() {
    this.recovery.finishedAt =
      new Date();

    this.recovery.durationMs =
      this.calculateDuration(
        this.recovery.startedAt,
        this.recovery.finishedAt
      );

    return this;
  }

  /* -------------------------------------------------------
   * CALCULATE DURATION
   * ----------------------------------------------------- */

  calculateDuration(
    startedAt,
    finishedAt
  ) {
    if (
      !startedAt ||
      !finishedAt
    ) {
      return 0;
    }

    return Math.max(
      0,
      finishedAt.getTime() -
        startedAt.getTime()
    );
  }

  /* -------------------------------------------------------
   * SERIALIZE ERROR
   * ----------------------------------------------------- */

  serializeError(
    error
  ) {
    if (!error) {
      return null;
    }

    if (
      typeof error ===
      "string"
    ) {
      return {
        name:
          "Error",

        message:
          error,
      };
    }

    return {
      name:
        error.name ||
        "Error",

      message:
        error.message ||
        "Rollback execution failed.",

      code:
        error.code ??
        null,
    };
  }

  /* -------------------------------------------------------
   * RESULT
   * ----------------------------------------------------- */

  result() {
    return {
      operation:
        this.operation,

      strategy:
        this.strategy,

      status:
        this.status,

      startedAt:
        this.startedAt,

      finishedAt:
        this.finishedAt,

      durationMs:
        this.durationMs,

      steps:
        this.steps.map(
          (step) => ({
            ...step,
          })
        ),

      recovery: {
        ...this.recovery,
      },
    };
  }
}

export {
  DeploymentRollbackExecution,
};

export default DeploymentRollbackExecution;