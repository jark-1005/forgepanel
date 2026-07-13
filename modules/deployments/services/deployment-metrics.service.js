import deploymentMetricsRepository from "../repositories/deployment-metrics.repository.js";

import deploymentPolicyService from "./deployment-policy.service.js";

class DeploymentMetricsService {
  /*
  -------------------------------------------------------
  RECORD METRIC
  -------------------------------------------------------
  */

  async record({
    deploymentId,
    projectId,
    serverId,
    operation =
      "deployment",
    metric,
    value,
    unit = "",
    dimensions = {},
    source =
      "worker",
    observedAt =
      new Date(),
  }) {
    if (
      !deploymentId ||
      !projectId ||
      !serverId
    ) {
      throw new TypeError(
        "Deployment metric context is incomplete."
      );
    }

    if (
      !metric ||
      typeof metric !==
        "string"
    ) {
      throw new TypeError(
        "Deployment metric name is required."
      );
    }

    if (
      typeof value !==
        "number" ||
      !Number.isFinite(
        value
      )
    ) {
      throw new TypeError(
        "Deployment metric value must be a finite number."
      );
    }

    const policy =
      await deploymentPolicyService
        .resolve(
          projectId
        );

    if (
      !policy.metricsEnabled
    ) {
      return null;
    }

    return deploymentMetricsRepository
      .create({
        deployment:
          deploymentId,

        project:
          projectId,

        server:
          serverId,

        operation,

        metric:
          metric.trim(),

        value,

        unit,

        dimensions,

        source,

        observedAt,
      });
  }

  /*
  -------------------------------------------------------
  RECORD EXECUTION
  -------------------------------------------------------
  */

  async recordExecution({
    deploymentId,
    projectId,
    serverId,
    executionResult,
  }) {
    if (
      !executionResult ||
      typeof executionResult !==
        "object"
    ) {
      return [];
    }

    const operation =
      executionResult.operation ===
      "rollback"
        ? "rollback"
        : "deployment";

    const steps =
      Array.isArray(
        executionResult.steps
      )
        ? executionResult.steps
        : [];

    const metrics = [];

    if (
      Number.isFinite(
        executionResult.durationMs
      )
    ) {
      metrics.push({
        deployment:
          deploymentId,

        project:
          projectId,

        server:
          serverId,

        operation,

        metric:
          "execution.duration",

        value:
          executionResult.durationMs,

        unit:
          "ms",

        source:
          "worker",

        dimensions: {
          status:
            executionResult.status ||
            "unknown",
        },

        observedAt:
          new Date(),
      });
    }

    for (
      const step of
      steps
    ) {
      if (
        !Number.isFinite(
          step?.durationMs
        )
      ) {
        continue;
      }

      metrics.push({
        deployment:
          deploymentId,

        project:
          projectId,

        server:
          serverId,

        operation,

        metric:
          "execution.step.duration",

        value:
          step.durationMs,

        unit:
          "ms",

        source:
          "worker",

        dimensions: {
          step:
            step.name ||
            "UNKNOWN",

          status:
            step.status ||
            "unknown",
        },

        observedAt:
          new Date(),
      });
    }

    const recovery =
      executionResult.recovery;

    if (
      recovery &&
      Number.isFinite(
        recovery.durationMs
      )
    ) {
      metrics.push({
        deployment:
          deploymentId,

        project:
          projectId,

        server:
          serverId,

        operation:
          "recovery",

        metric:
          "recovery.duration",

        value:
          recovery.durationMs,

        unit:
          "ms",

        source:
          "recovery",

        dimensions: {
          attempted:
            Boolean(
              recovery.attempted
            ),

          successful:
            Boolean(
              recovery.successful
            ),
        },

        observedAt:
          new Date(),
      });
    }

    const policy =
      await deploymentPolicyService
        .resolve(
          projectId
        );

    if (
      !policy.metricsEnabled ||
      metrics.length ===
        0
    ) {
      return [];
    }

    return deploymentMetricsRepository
      .createMany(
        metrics
      );
  }

  /*
  -------------------------------------------------------
  RECORD QUEUE ATTEMPT
  -------------------------------------------------------
  */

  async recordQueueAttempt({
    deploymentId,
    projectId,
    serverId,
    attempt,
    dimensions = {},
  }) {
    return this.record({
      deploymentId,
      projectId,
      serverId,

      metric:
        "queue.attempt",

      value:
        attempt,

      unit:
        "count",

      source:
        "queue",

      dimensions,
    });
  }

  /*
  -------------------------------------------------------
  GET DEPLOYMENT METRICS
  -------------------------------------------------------
  */

  async getByDeployment(
    deploymentId
  ) {
    return deploymentMetricsRepository
      .findByDeployment(
        deploymentId
      );
  }

  /*
  -------------------------------------------------------
  GET PROJECT METRICS
  -------------------------------------------------------
  */

  async getByProject(
    projectId,
    filter = {}
  ) {
    return deploymentMetricsRepository
      .findByProject(
        projectId,
        filter
      );
  }
}

export {
  DeploymentMetricsService,
};

export default new DeploymentMetricsService();