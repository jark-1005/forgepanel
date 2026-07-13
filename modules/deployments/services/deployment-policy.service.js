import deploymentPolicyRepository from "../repositories/deployment-policy.repository.js";

class DeploymentPolicyService {
  /*
  -------------------------------------------------------
  DEFAULT POLICY
  -------------------------------------------------------
  */

  getDefaultPolicy() {
    return {
      enabled:
        true,

      maxConcurrentOperations:
        1,

      rejectConcurrentOperation:
        true,

      claimTimeoutMs:
        300000,

      heartbeatIntervalMs:
        15000,

      maxQueueAttempts:
        3,

      recoverStaleClaims:
        true,

      maxRetainedReleases:
        10,

      retainFailedReleases:
        true,

      requireHealthCheck:
        false,

      failOnUnhealthyRelease:
        true,

      automaticRollback:
        false,

      rollbackOnHealthFailure:
        true,

      metricsEnabled:
        true,
    };
  }

  /*
  -------------------------------------------------------
  RESOLVE POLICY
  -------------------------------------------------------
  */

  async resolve(
    projectId
  ) {
    const policy =
      await deploymentPolicyRepository
        .findByProject(
          projectId
        );

    if (
      !policy
    ) {
      return {
        ...this.getDefaultPolicy(),

        project:
          projectId,

        persisted:
          false,
      };
    }

    return {
      ...this.getDefaultPolicy(),

      ...policy.toObject(),

      persisted:
        true,
    };
  }

  /*
  -------------------------------------------------------
  ENSURE POLICY
  -------------------------------------------------------
  */

  async ensure(
    projectId,
    currentUser = null
  ) {
    return deploymentPolicyRepository
      .findOrCreate(
        projectId,
        {
          ...this.getDefaultPolicy(),

          createdBy:
            currentUser?._id ||
            null,

          updatedBy:
            currentUser?._id ||
            null,
        }
      );
  }

  /*
  -------------------------------------------------------
  UPDATE POLICY
  -------------------------------------------------------
  */

  async update(
    projectId,
    data,
    currentUser = null
  ) {
    const allowedFields =
      [
        "enabled",
        "maxConcurrentOperations",
        "rejectConcurrentOperation",
        "claimTimeoutMs",
        "heartbeatIntervalMs",
        "maxQueueAttempts",
        "recoverStaleClaims",
        "maxRetainedReleases",
        "retainFailedReleases",
        "requireHealthCheck",
        "failOnUnhealthyRelease",
        "automaticRollback",
        "rollbackOnHealthFailure",
        "metricsEnabled",
      ];

    const update = {};

    for (
      const field of
      allowedFields
    ) {
      if (
        Object.prototype.hasOwnProperty.call(
          data,
          field
        )
      ) {
        update[field] =
          data[field];
      }
    }

    update.updatedBy =
      currentUser?._id ||
      null;

    return deploymentPolicyRepository
      .upsert(
        projectId,
        update
      );
  }
}

export {
  DeploymentPolicyService,
};

export default new DeploymentPolicyService();