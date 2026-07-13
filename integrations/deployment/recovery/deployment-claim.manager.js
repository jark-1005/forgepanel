import deploymentRepository from "../../../modules/deployments/repositories/deployments.repository.js";

import deploymentPolicyService from "../../../modules/deployments/services/deployment-policy.service.js";

/* -------------------------------------------------------
 * DEPLOYMENT CLAIM MANAGER
 * ----------------------------------------------------- */

class DeploymentClaimManager {
  constructor() {
    this.heartbeats =
      new Map();
  }

  /* -------------------------------------------------------
   * CLAIM
   * ----------------------------------------------------- */

  async claim(
    deployment
  ) {
    this.assertDeployment(
      deployment
    );

    const claimedDeployment =
      await deploymentRepository
        .claimQueued(
          deployment._id
        );

    if (
      !claimedDeployment
    ) {
      return null;
    }

    return claimedDeployment;
  }

  /* -------------------------------------------------------
   * START HEARTBEAT
   * ----------------------------------------------------- */

  async startHeartbeat(
    deployment
  ) {
    this.assertDeployment(
      deployment
    );

    const deploymentId =
      deployment._id.toString();

    const claimToken =
      deployment.claimToken;

    if (
      !claimToken
    ) {
      throw new Error(
        "Deployment heartbeat requires an active claim token."
      );
    }

    this.stopHeartbeat(
      deploymentId
    );

    const projectId =
      deployment.project?._id ||
      deployment.project;

    const policy =
      await deploymentPolicyService
        .resolve(
          projectId
        );

    const intervalMs =
      Math.max(
        1000,
        policy.heartbeatIntervalMs
      );

    const heartbeat =
      setInterval(
        async () => {
          try {
            const updated =
              await deploymentRepository
                .heartbeatClaim(
                  deploymentId,
                  claimToken,
                  new Date()
                );

            if (
              !updated
            ) {
              this.stopHeartbeat(
                deploymentId
              );
            }
          } catch (error) {
            console.error(
              `Deployment heartbeat failed for ${deploymentId}:`,
              error
            );
          }
        },
        intervalMs
      );

    heartbeat.unref?.();

    this.heartbeats.set(
      deploymentId,
      heartbeat
    );

    return {
      deploymentId,

      claimToken,

      intervalMs,
    };
  }

  /* -------------------------------------------------------
   * STOP HEARTBEAT
   * ----------------------------------------------------- */

  stopHeartbeat(
    deploymentId
  ) {
    const normalizedDeploymentId =
      deploymentId.toString();

    const heartbeat =
      this.heartbeats.get(
        normalizedDeploymentId
      );

    if (
      !heartbeat
    ) {
      return false;
    }

    clearInterval(
      heartbeat
    );

    this.heartbeats.delete(
      normalizedDeploymentId
    );

    return true;
  }

  /* -------------------------------------------------------
   * STOP ALL HEARTBEATS
   * ----------------------------------------------------- */

  stopAll() {
    for (
      const heartbeat of
      this.heartbeats.values()
    ) {
      clearInterval(
        heartbeat
      );
    }

    this.heartbeats.clear();
  }

  /* -------------------------------------------------------
   * COMPLETE
   * ----------------------------------------------------- */

  async complete(
    deployment,
    data
  ) {
    this.assertDeployment(
      deployment
    );

    this.stopHeartbeat(
      deployment._id
    );

    if (
      !deployment.claimToken
    ) {
      throw new Error(
        "Deployment completion requires an active claim token."
      );
    }

    return deploymentRepository
      .completeRunning(
        deployment._id,
        deployment.claimToken,
        data
      );
  }

  /* -------------------------------------------------------
   * RELEASE
   * ----------------------------------------------------- */

  async release(
    deployment
  ) {
    this.assertDeployment(
      deployment
    );

    this.stopHeartbeat(
      deployment._id
    );

    if (
      !deployment.claimToken
    ) {
      return null;
    }

    return deploymentRepository
      .releaseClaim(
        deployment._id,
        deployment.claimToken,
        new Date()
      );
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
        "Deployment claim manager requires a valid deployment."
      );
    }

    if (
      !deployment.project
    ) {
      throw new TypeError(
        "Deployment claim manager requires a deployment project."
      );
    }
  }
}

const deploymentClaimManager =
  new DeploymentClaimManager();

export {
  DeploymentClaimManager,
};

export default deploymentClaimManager;