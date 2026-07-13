import DeploymentExecution from "./deployment-execution.js";

import deploymentStepRunner from "./deployment-step-runner.js";

/* -------------------------------------------------------
 * DEPLOYMENT ORCHESTRATOR
 * ----------------------------------------------------- */

class DeploymentOrchestrator {
  constructor({
    deploymentService,
    stepRunner =
      deploymentStepRunner,
  }) {
    if (!deploymentService) {
      throw new TypeError(
        "Deployment orchestrator requires a deployment service."
      );
    }

    if (
      !stepRunner ||
      typeof stepRunner.run !==
        "function"
    ) {
      throw new TypeError(
        "Deployment orchestrator requires a valid step runner."
      );
    }

    this.deploymentService =
      deploymentService;

    this.stepRunner =
      stepRunner;
  }

  /* -------------------------------------------------------
   * DEPLOY PROJECT
   * ----------------------------------------------------- */

  async deploy({
    projectId,
    currentUser,
  }) {
    const {
      project,
      server,
      projectPath,
    } = await this.deploymentService
      .getDeploymentContext(
        projectId,
        currentUser
      );

    const execution =
      new DeploymentExecution({
        project,
        server,
        projectPath,
      });

    try {
      /* ---------------------------------------------------
       * PREFLIGHT
       * ------------------------------------------------- */

      const preflight =
        await this.stepRunner.run({
          execution,

          name:
            "PREFLIGHT",

          execute: () =>
            this.deploymentService
              .getProjectDeploymentPreflight(
                projectId,
                currentUser
              ),
        });

      execution.setPreflight(
        preflight
      );

      /* ---------------------------------------------------
       * SOURCE UPDATE
       * ------------------------------------------------- */

      await this.stepRunner.run({
        execution,

        name:
          "SOURCE_UPDATE",

        execute: () =>
          this.deploymentService
            .executeProjectSourceUpdate({
              project,

              server,

              projectPath,

              preflight,
            }),
      });

       /* ---------------------------------------------------
       * STRATEGY RESOLUTION
       * ------------------------------------------------- */

      const strategyResolution =
        await this.stepRunner.run({
          execution,

          name:
            "STRATEGY_RESOLUTION",

          execute: () =>
            this.deploymentService
              .resolveProjectDeploymentStrategy(
                server,
                projectPath
              ),

          projectResult: (
            result
          ) => ({
            strategy:
              result?.strategy
                ?.getName?.() ??
              null,

            projectPath:
              result?.context
                ?.projectPath ??
              null,
          }),
        });

      execution.setStrategy({
        strategy:
          strategyResolution.strategy,

        context:
          strategyResolution.context,
      });
      /* ---------------------------------------------------
       * DEPENDENCIES
       * ------------------------------------------------- */

      await this.stepRunner.run({
        execution,

        name:
          "DEPENDENCIES",

        execute: () =>
          execution.strategy
            .installDependencies(
              execution.strategyContext
            ),
      });

      /* ---------------------------------------------------
       * BUILD
       * ------------------------------------------------- */

      await this.stepRunner.run({
        execution,

        name:
          "BUILD",

        execute: () =>
          execution.strategy
            .build(
              execution.strategyContext
            ),
      });

      execution.markSuccess();

      return execution;
   } catch (error) {
  execution.markFailed();

  const deploymentExecution =
    execution.result();

  const existingErrors =
    error.errors;

  error.errors = {
    ...(
      existingErrors &&
      typeof existingErrors === "object" &&
      !Array.isArray(existingErrors)
        ? existingErrors
        : {}
    ),

    deploymentExecution,
  };

  throw error;
}
  }
}

export {
  DeploymentOrchestrator,
};

export default DeploymentOrchestrator;
