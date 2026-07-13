import deploymentRepository from "../repositories/deployments.repository.js";

import projectRepository from "../../projects/repositories/project.repository.js";

import deploymentPolicyService from "./deployment-policy.service.js";

import deploymentMetricsService from "./deployment-metrics.service.js";

import {
  DEPLOYMENT_OPERATIONS,
} from "../constants/deployment-operations.constants.js";

/* -------------------------------------------------------
 * DEPLOYMENT RECOVERY SERVICE
 * ----------------------------------------------------- */

class DeploymentRecoveryService {
  /* -------------------------------------------------------
   * FIND STALE CLAIMS
   * ----------------------------------------------------- */

  async findStaleClaims({
    now = new Date(),
    defaultTimeoutMs =
      300000,
  } = {}) {
    const staleBefore =
      new Date(
        now.getTime() -
        defaultTimeoutMs
      );

    return deploymentRepository
      .findStaleClaimedDeployments({
        staleBefore,
      });
  }

  /* -------------------------------------------------------
   * RECOVER STALE CLAIM
   * ----------------------------------------------------- */

  async recoverStaleClaim(
    deployment
  ) {
    this.assertDeployment(
      deployment
    );

    const projectId =
      deployment.project?._id ||
      deployment.project;

    const serverId =
      deployment.server?._id ||
      deployment.server;

    const policy =
      await deploymentPolicyService
        .resolve(
          projectId
        );

    if (
      !policy.recoverStaleClaims
    ) {
      return {
        recovered:
          false,

        reason:
          "policy-disabled",

        deployment,
      };
    }

    if (
      deployment.queueAttempt >=
      policy.maxQueueAttempts
    ) {
      const failedDeployment =
        await deploymentRepository
          .update(
            deployment._id,
            {
              status:
                "failed",

              finishedAt:
                new Date(),

              errorMessage:
                "Deployment exceeded the maximum queue recovery attempts.",

              claimState:
                "released",

              claimToken:
                "",

              claimReleasedAt:
                new Date(),
            }
          );

      await projectRepository
        .releaseDeploymentLock(
          projectId
        );

      await deploymentMetricsService
        .record({
          deploymentId:
            deployment._id,

          projectId,

          serverId,

          operation:
            deployment.operation ||
            DEPLOYMENT_OPERATIONS
              .DEPLOYMENT,

          metric:
            "queue.recovery.exhausted",

          value:
            1,

          unit:
            "count",

          source:
            "reconciliation",

          dimensions: {
            queueAttempt:
              deployment.queueAttempt,

            maxQueueAttempts:
              policy.maxQueueAttempts,
          },
        });

      return {
        recovered:
          false,

        reason:
          "attempts-exhausted",

        deployment:
          failedDeployment,
      };
    }

    const staleDeployment =
      await deploymentRepository
        .markClaimStale(
          deployment._id,
          deployment.claimToken,
          new Date()
        );

    if (
      !staleDeployment
    ) {
      return {
        recovered:
          false,

        reason:
          "claim-changed",

        deployment,
      };
    }

    const requeuedDeployment =
      await deploymentRepository
        .requeueStaleClaim(
          staleDeployment._id,
          staleDeployment.claimToken,
          new Date()
        );

    if (
      !requeuedDeployment
    ) {
      return {
        recovered:
          false,

        reason:
          "requeue-failed",

        deployment:
          staleDeployment,
      };
    }

    await projectRepository
      .releaseDeploymentLock(
        projectId
      );

    await deploymentMetricsService
      .record({
        deploymentId:
          deployment._id,

        projectId,

        serverId,

        operation:
          deployment.operation ||
          DEPLOYMENT_OPERATIONS
            .DEPLOYMENT,

        metric:
          "queue.recovery.requeued",

        value:
          1,

        unit:
          "count",

        source:
          "reconciliation",

        dimensions: {
          queueAttempt:
            deployment.queueAttempt,
        },
      });

    return {
      recovered:
        true,

      reason:
        "requeued",

      deployment:
        requeuedDeployment,
    };
  }

  /* -------------------------------------------------------
   * RECOVER ALL STALE CLAIMS
   * ----------------------------------------------------- */

  async recoverAllStaleClaims(
    options = {}
  ) {
    const staleDeployments =
      await this.findStaleClaims(
        options
      );

    const results = [];

    for (
      const deployment of
      staleDeployments
    ) {
      try {
        const result =
          await this.recoverStaleClaim(
            deployment
          );

        results.push(
          result
        );
      } catch (error) {
        results.push({
          recovered:
            false,

          reason:
            "recovery-error",

          deployment,

          error,
        });
      }
    }

    return results;
  }

  /* -------------------------------------------------------
   * RELEASE ORPHANED PROJECT LOCK
   * ----------------------------------------------------- */

  async releaseOrphanedProjectLock(
    project
  ) {
    if (
      !project ||
      !project._id
    ) {
      throw new TypeError(
        "Deployment recovery requires a valid project."
      );
    }

    if (
      !project.deploymentLocked
    ) {
      return {
        released:
          false,

        reason:
          "not-locked",
      };
    }

    const activeOperation =
      await deploymentRepository
        .findActiveProjectOperation(
          project._id
        );

    if (
      activeOperation
    ) {
      return {
        released:
          false,

        reason:
          "active-operation",
      };
    }

    const releasedProject =
      await projectRepository
        .releaseDeploymentLock(
          project._id
        );

    return {
      released:
        Boolean(
          releasedProject
        ),

      reason:
        releasedProject
          ? "orphaned-lock-released"
          : "project-not-found",

      project:
        releasedProject,
    };
  }

  /* -------------------------------------------------------
   * ASSERT DEPLOYMENT
   * ----------------------------------------------------- */

  assertDeployment(
    deployment
  ) {
    if (
      !deployment ||
      !deployment._id
    ) {
      throw new TypeError(
        "Deployment recovery service requires a valid deployment."
      );
    }

    if (
      !deployment.project
    ) {
      throw new TypeError(
        "Deployment recovery service requires a project."
      );
    }

    if (
      !deployment.server
    ) {
      throw new TypeError(
        "Deployment recovery service requires a server."
      );
    }

    if (
      !deployment.claimToken
    ) {
      throw new TypeError(
        "Deployment recovery service requires an active claim token."
      );
    }
  }
}

export {
  DeploymentRecoveryService,
};

export default new DeploymentRecoveryService();