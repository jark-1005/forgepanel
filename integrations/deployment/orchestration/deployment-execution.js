/* -------------------------------------------------------
 * DEPLOYMENT EXECUTION
 * ----------------------------------------------------- */

class DeploymentExecution {
  constructor({
    project,
    server,
    projectPath,
  }) {
    if (!project) {
      throw new TypeError(
        "Deployment execution requires a project."
      );
    }

    if (!server) {
      throw new TypeError(
        "Deployment execution requires a server."
      );
    }

    const normalizedProjectPath =
      String(
        projectPath ?? ""
      ).trim();

    if (!normalizedProjectPath) {
      throw new TypeError(
        "Deployment execution requires a project path."
      );
    }

    this.project =
      project;

    this.server =
      server;

    this.projectPath =
      normalizedProjectPath;

    this.startedAt =
      new Date();

    this.finishedAt =
      null;

    this.status =
      "running";

    this.strategy =
      null;

    this.strategyContext =
      null;

    this.preflight =
      null;

    this.steps =
      [];
  }

  /* -------------------------------------------------------
   * PROJECT ID
   * ----------------------------------------------------- */

  getProjectId() {
    return String(
      this.project?._id ?? ""
    );
  }

  /* -------------------------------------------------------
   * SERVER ID
   * ----------------------------------------------------- */

  getServerId() {
    return String(
      this.server?._id ?? ""
    );
  }

  /* -------------------------------------------------------
   * SET PREFLIGHT
   * ----------------------------------------------------- */

  setPreflight(
    preflight
  ) {
    this.preflight =
      preflight;

    return this;
  }

  /* -------------------------------------------------------
   * SET STRATEGY
   * ----------------------------------------------------- */

  setStrategy({
    strategy,
    context,
  }) {
    if (
      !strategy ||
      typeof strategy.getName !==
        "function"
    ) {
      throw new TypeError(
        "Deployment execution requires a valid deployment strategy."
      );
    }

    if (!context) {
      throw new TypeError(
        "Deployment execution requires a strategy context."
      );
    }

    this.strategy =
      strategy;

    this.strategyContext =
      context;

    return this;
  }

  /* -------------------------------------------------------
   * GET STRATEGY NAME
   * ----------------------------------------------------- */

  getStrategyName() {
    if (!this.strategy) {
      return null;
    }

    return this.strategy.getName();
  }

  /* -------------------------------------------------------
   * ADD STEP
   * ----------------------------------------------------- */

  addStep(
    step
  ) {
    if (
      !step ||
      typeof step !== "object"
    ) {
      throw new TypeError(
        "Deployment execution step must be an object."
      );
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
    this.status =
      "success";

    this.finishedAt =
      new Date();

    return this;
  }

  /* -------------------------------------------------------
   * MARK FAILED
   * ----------------------------------------------------- */

  markFailed() {
    this.status =
      "failed";

    this.finishedAt =
      new Date();

    return this;
  }

  /* -------------------------------------------------------
   * DURATION
   * ----------------------------------------------------- */

  getDurationMs() {
    const finishedAt =
      this.finishedAt ??
      new Date();

    return Math.max(
      0,
      finishedAt.getTime() -
        this.startedAt.getTime()
    );
  }

  /* -------------------------------------------------------
   * RESULT
   * ----------------------------------------------------- */

  result() {
    return {
      projectId:
        this.getProjectId(),

      serverId:
        this.getServerId(),

      status:
        this.status,

      strategy:
        this.getStrategyName(),

      startedAt:
        this.startedAt.toISOString(),

      finishedAt:
        this.finishedAt
          ? this.finishedAt.toISOString()
          : null,

      durationMs:
        this.getDurationMs(),

      steps:
        this.steps.map(
          (step) => ({
            ...step,
          })
        ),
    };
  }
}

export {
  DeploymentExecution,
};

export default DeploymentExecution;