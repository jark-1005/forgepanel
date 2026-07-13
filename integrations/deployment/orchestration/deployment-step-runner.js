import projectDeploymentErrorDiagnostics
  from "./deployment-error-diagnostics.js";

/* -------------------------------------------------------
 * DEPLOYMENT STEP RUNNER
 * ----------------------------------------------------- */

class DeploymentStepRunner {
  /* -------------------------------------------------------
   * RUN DEPLOYMENT STEP
   * ----------------------------------------------------- */

  async run({
    execution,
    name,
    execute,
    projectResult,
  }) {
    if (
      !execution ||
      typeof execution.addStep !==
        "function"
    ) {
      throw new TypeError(
        "Deployment step runner requires a valid deployment execution."
      );
    }

    const normalizedName =
      String(
        name ?? ""
      )
        .trim()
        .toUpperCase();

    if (!normalizedName) {
      throw new TypeError(
        "Deployment step runner requires a step name."
      );
    }

    if (
      typeof execute !==
      "function"
    ) {
      throw new TypeError(
        "Deployment step runner requires an execute function."
      );
    }

    if (
      projectResult !==
        undefined &&
      typeof projectResult !==
        "function"
    ) {
      throw new TypeError(
        "Deployment step result projection must be a function."
      );
    }

    const startedAt =
      new Date();

    try {
      const result =
        await execute();

      const finishedAt =
        new Date();

      const recordedResult =
        projectResult
          ? await projectResult(
              result
            )
          : result;

      const step = {
        name:
          normalizedName,

        status:
          "success",

        startedAt:
          startedAt.toISOString(),

        finishedAt:
          finishedAt.toISOString(),

        durationMs:
          Math.max(
            0,
            finishedAt.getTime() -
              startedAt.getTime()
          ),

        result:
          recordedResult ??
          null,
      };

      execution.addStep(
        step
      );

      return result;
    } catch (error) {
      const finishedAt =
        new Date();

      const step = {
        name:
          normalizedName,

        status:
          "failed",

        startedAt:
          startedAt.toISOString(),

        finishedAt:
          finishedAt.toISOString(),

        durationMs:
          Math.max(
            0,
            finishedAt.getTime() -
              startedAt.getTime()
          ),

        error:
          this.serializeError(
            error
          ),
      };

      execution.addStep(
        step
      );

      throw error;
    }
  }

  /* -------------------------------------------------------
   * SERIALIZE STEP ERROR
   * ----------------------------------------------------- */

  serializeError(
    error
  ) {
    if (!error) {
      return {
        name:
          "Error",

        message:
          "Deployment step failed.",
      };
    }

    const diagnostics =
      projectDeploymentErrorDiagnostics(
        error
      );

    const serialized = {
      name:
        error.name ??
        "Error",

      message:
        error.message ??
        "Deployment step failed.",
    };

    if (
      diagnostics.code !==
      undefined
    ) {
      serialized.code =
        diagnostics.code;
    }

    if (
      diagnostics.statusCode !==
      undefined
    ) {
      serialized.statusCode =
        diagnostics.statusCode;
    }

    if (
      diagnostics.exitCode !==
      undefined
    ) {
      serialized.exitCode =
        diagnostics.exitCode;
    }

    if (
      diagnostics.timedOut !==
      undefined
    ) {
      serialized.timedOut =
        diagnostics.timedOut;
    }

    if (
      diagnostics.stdout !==
      undefined
    ) {
      serialized.stdout =
        diagnostics.stdout;
    }

    if (
      diagnostics.stderr !==
      undefined
    ) {
      serialized.stderr =
        diagnostics.stderr;
    }

    if (
      Object.keys(
        diagnostics
      ).length > 0
    ) {
      serialized.errors =
        diagnostics;
    }

    return serialized;
  }
}

const deploymentStepRunner =
  new DeploymentStepRunner();

export {
  DeploymentStepRunner,
};

export default deploymentStepRunner;