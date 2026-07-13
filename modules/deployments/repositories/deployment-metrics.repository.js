import DeploymentMetric from "../../../models/DeploymentMetric.js";

class DeploymentMetricsRepository {
  /*
  -------------------------------------------------------
  CREATE
  -------------------------------------------------------
  */

  async create(data) {
    return DeploymentMetric.create(
      data
    );
  }

  /*
  -------------------------------------------------------
  CREATE MANY
  -------------------------------------------------------
  */

  async createMany(
    metrics
  ) {
    if (
      !Array.isArray(
        metrics
      ) ||
      metrics.length ===
        0
    ) {
      return [];
    }

    return DeploymentMetric.insertMany(
      metrics
    );
  }

  /*
  -------------------------------------------------------
  FIND BY DEPLOYMENT
  -------------------------------------------------------
  */

  async findByDeployment(
    deploymentId
  ) {
    return DeploymentMetric.find({
      deployment:
        deploymentId,
    }).sort({
      observedAt:
        1,
    });
  }

  /*
  -------------------------------------------------------
  FIND BY PROJECT
  -------------------------------------------------------
  */

  async findByProject(
    projectId,
    {
      operation,
      metric,
      limit = 500,
    } = {}
  ) {
    const filter = {
      project:
        projectId,
    };

    if (
      operation
    ) {
      filter.operation =
        operation;
    }

    if (
      metric
    ) {
      filter.metric =
        metric;
    }

    return DeploymentMetric.find(
      filter
    )
      .sort({
        observedAt:
          -1,
      })
      .limit(
        limit
      );
  }

  /*
  -------------------------------------------------------
  FIND LATEST METRIC
  -------------------------------------------------------
  */

  async findLatest({
    deploymentId,
    metric,
  }) {
    return DeploymentMetric.findOne({
      deployment:
        deploymentId,

      metric,
    }).sort({
      observedAt:
        -1,
    });
  }

  /*
  -------------------------------------------------------
  DELETE DEPLOYMENT METRICS
  -------------------------------------------------------
  */

  async deleteByDeployment(
    deploymentId
  ) {
    return DeploymentMetric.deleteMany({
      deployment:
        deploymentId,
    });
  }
}

export {
  DeploymentMetricsRepository,
};

export default new DeploymentMetricsRepository();