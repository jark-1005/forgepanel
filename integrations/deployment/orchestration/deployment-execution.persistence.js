
import deploymentLogService from "../../../modules/deployments/services/deployment-log.service.js";

import {
  cloneDiagnosticValue,
} from "./deployment-error-diagnostics.js";
/* -------------------------------------------------------
 * DEPLOYMENT EXECUTION PERSISTENCE
 * ----------------------------------------------------- */

class DeploymentExecutionPersistence {
  /* -------------------------------------------------------
   * PERSIST EXECUTION
   * ----------------------------------------------------- */

  /* -------------------------------------------------------
   * PERSIST EXECUTION
   * ----------------------------------------------------- */

  async persist({
    deploymentId,
    projectId,
    serverId,
    execution,
  }) {
    this.assertPersistenceContext({
      deploymentId,
      projectId,
      serverId,
    });

    if (
      !execution ||
      typeof execution.result !==
        "function"
    ) {
      throw new TypeError(
        "Deployment execution persistence requires a valid deployment execution."
      );
    }

    const executionResult =
      execution.result();

    const operation =
      this.resolveExecutionOperation(
        executionResult
      );

    await this.persistExecutionSteps({
      deploymentId,
      projectId,
      serverId,
      steps:
        executionResult.steps,
      operation,
    });

    await this.persistExecutionSummary({
      deploymentId,
      projectId,
      serverId,
      executionResult,
    });

    return executionResult;
  }

  /* -------------------------------------------------------
   * PERSIST SERIALIZED EXECUTION RESULT
   * ----------------------------------------------------- */

  /* -------------------------------------------------------
   * PERSIST SERIALIZED EXECUTION RESULT
   * ----------------------------------------------------- */

  async persistExecutionResult({
    deploymentId,
    projectId,
    serverId,
    executionResult,
  }) {
    this.assertPersistenceContext({
      deploymentId,
      projectId,
      serverId,
    });

    if (
      !executionResult ||
      typeof executionResult !==
        "object" ||
      Array.isArray(
        executionResult
      )
    ) {
      throw new TypeError(
        "Deployment execution persistence requires a valid serialized execution result."
      );
    }

    const operation =
      this.resolveExecutionOperation(
        executionResult
      );

    await this.persistExecutionSteps({
      deploymentId,
      projectId,
      serverId,
      steps:
        executionResult.steps,
      operation,
    });

    await this.persistExecutionSummary({
      deploymentId,
      projectId,
      serverId,
      executionResult,
    });

    return executionResult;
  }
  /* -------------------------------------------------------
   * ASSERT PERSISTENCE CONTEXT
   * ----------------------------------------------------- */

  assertPersistenceContext({
    deploymentId,
    projectId,
    serverId,
  }) {
    if (!deploymentId) {
      throw new TypeError(
        "Deployment execution persistence requires a deployment ID."
      );
    }

    if (!projectId) {
      throw new TypeError(
        "Deployment execution persistence requires a project ID."
      );
    }

    if (!serverId) {
      throw new TypeError(
        "Deployment execution persistence requires a server ID."
      );
    }
  }
  /* -------------------------------------------------------
   * RESOLVE EXECUTION OPERATION
   * ----------------------------------------------------- */

  resolveExecutionOperation(
    executionResult
  ) {
    const operation =
      String(
        executionResult?.operation ??
        "deployment"
      )
        .trim()
        .toLowerCase();

    if (
      operation ===
      "rollback"
    ) {
      return "rollback";
    }

    return "deployment";
  }
  /* -------------------------------------------------------
   * PERSIST EXECUTION SUMMARY
   * ----------------------------------------------------- */

  /* -------------------------------------------------------
   * PERSIST EXECUTION SUMMARY
   * ----------------------------------------------------- */

  async persistExecutionSummary({
    deploymentId,
    projectId,
    serverId,
    executionResult,
  }) {
    const operation =
      this.resolveExecutionOperation(
        executionResult
      );

    return deploymentLogService.create(
      deploymentId,
      projectId,
      serverId,
      {
        level:
          this.resolveExecutionLevel(
            executionResult.status
          ),

        step:
          operation ===
          "rollback"
            ? "ROLLBACK"
            : "ORCHESTRATION",

        message:
          this.resolveExecutionMessage(
            executionResult.status,
            operation
          ),

        metadata: {
          type:
            `${operation}-execution`,

          operation,

          status:
            executionResult.status,

          strategy:
            executionResult.strategy ??
            null,

          startedAt:
            executionResult.startedAt,

          finishedAt:
            executionResult.finishedAt,

          durationMs:
            executionResult.durationMs,

          recovery:
            operation ===
            "rollback"
              ? cloneDiagnosticValue(
                  executionResult.recovery
                )
              : undefined,
        },
      }
    );
  }
  /* -------------------------------------------------------
   * PERSIST EXECUTION STEPS
   * ----------------------------------------------------- */

   /* -------------------------------------------------------
   * PERSIST EXECUTION STEPS
   * ----------------------------------------------------- */

  async persistExecutionSteps({
    deploymentId,
    projectId,
    serverId,
    steps,
    operation = "deployment",
  }) {
    if (!Array.isArray(steps)) {
      return [];
    }

    const persistedSteps = [];

    for (
      const step of
      steps
    ) {
      const persistedStep =
        await this.persistExecutionStep({
          deploymentId,
          projectId,
          serverId,
          step,
          operation,
        });

      persistedSteps.push(
        persistedStep
      );
    }

    return persistedSteps;
  }
  /* -------------------------------------------------------
   * PERSIST EXECUTION STEP
   * ----------------------------------------------------- */

  /* -------------------------------------------------------
   * PERSIST EXECUTION STEP
   * ----------------------------------------------------- */

  async persistExecutionStep({
    deploymentId,
    projectId,
    serverId,
    step,
    operation = "deployment",
  }) {
    if (
      !step ||
      typeof step !==
        "object"
    ) {
      throw new TypeError(
        "Deployment execution persistence requires a valid execution step."
      );
    }

    return deploymentLogService.create(
      deploymentId,
      projectId,
      serverId,
      {
        level:
          this.resolveStepLevel(
            step.status
          ),

        step:
          String(
            step.name ??
            "UNKNOWN"
          )
            .trim()
            .toUpperCase(),

        message:
          this.resolveStepMessage(
            step,
            operation
          ),

        metadata:
          this.createStepMetadata(
            step,
            operation
          ),
      }
    );
  }

  /* -------------------------------------------------------
   * CREATE STEP METADATA
   * ----------------------------------------------------- */

  /* -------------------------------------------------------
   * CREATE STEP METADATA
   * ----------------------------------------------------- */

  /* -------------------------------------------------------
   * CREATE STEP METADATA
   * ----------------------------------------------------- */

  createStepMetadata(
    step,
    operation = "deployment"
  ) {
  const metadata = {
  type:
    operation ===
    "rollback"
      ? "rollback-execution-step"
      : "deployment-execution-step",

  operation,

  status:
    step.status ??
    null,

  startedAt:
    step.startedAt ??
    null,

  finishedAt:
    step.finishedAt ??
    null,

  durationMs:
    step.durationMs ??
    0,
};

    if (
      step.result !==
      undefined
    ) {
      const projectedResult =
        cloneDiagnosticValue(
          step.result
        );

      if (
        projectedResult !==
        undefined
      ) {
        metadata.result =
          projectedResult;
      }
    }

    if (
      step.error !==
      undefined
    ) {
      const projectedError =
        cloneDiagnosticValue(
          step.error
        );

      if (
        projectedError !==
        undefined
      ) {
        metadata.error =
          projectedError;
      }
    }

    return metadata;
  }
  /* -------------------------------------------------------
   * RESOLVE EXECUTION LEVEL
   * ----------------------------------------------------- */

  resolveExecutionLevel(
    status
  ) {
    if (
      status ===
      "success"
    ) {
      return "success";
    }

    if (
      status ===
      "failed"
    ) {
      return "error";
    }

    return "info";
  }

  /* -------------------------------------------------------
   * RESOLVE STEP LEVEL
   * ----------------------------------------------------- */

  resolveStepLevel(
    status
  ) {
    if (
      status ===
      "success"
    ) {
      return "success";
    }

    if (
      status ===
      "failed"
    ) {
      return "error";
    }

    return "info";
  }

  /* -------------------------------------------------------
   * RESOLVE EXECUTION MESSAGE
   * ----------------------------------------------------- */

   /* -------------------------------------------------------
   * RESOLVE EXECUTION MESSAGE
   * ----------------------------------------------------- */

  resolveExecutionMessage(
    status,
    operation = "deployment"
  ) {
    if (
      operation ===
      "rollback"
    ) {
      if (
        status ===
        "success"
      ) {
        return "Rollback execution completed successfully.";
      }

      if (
        status ===
        "failed"
      ) {
        return "Rollback execution failed.";
      }

      return "Rollback execution recorded.";
    }

    if (
      status ===
      "success"
    ) {
      return "Deployment orchestration completed successfully.";
    }

    if (
      status ===
      "failed"
    ) {
      return "Deployment orchestration failed.";
    }

    return "Deployment orchestration execution recorded.";
  }

  /* -------------------------------------------------------
   * RESOLVE STEP MESSAGE
   * ----------------------------------------------------- */

   /* -------------------------------------------------------
   * RESOLVE STEP MESSAGE
   * ----------------------------------------------------- */

  resolveStepMessage(
    step,
    operation = "deployment"
  ) {
    const stepName =
      String(
        step.name ??
        "UNKNOWN"
      )
        .trim()
        .toUpperCase();

    const operationLabel =
      operation ===
      "rollback"
        ? "rollback"
        : "deployment";

    if (
      step.status ===
      "success"
    ) {
      return `${stepName} ${operationLabel} step completed successfully.`;
    }

    if (
      step.status ===
      "failed"
    ) {
      return `${stepName} ${operationLabel} step failed.`;
    }

    return `${stepName} ${operationLabel} step recorded.`;
  }
}

const deploymentExecutionPersistence =
  new DeploymentExecutionPersistence();

export {
  DeploymentExecutionPersistence,
};

export default deploymentExecutionPersistence;

