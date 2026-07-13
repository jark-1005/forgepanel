import deploymentRepository from "../repositories/deployments.repository.js";

import deploymentPolicyService from "./deployment-policy.service.js";

import deploymentReleaseIdentity from "../../../integrations/deployment/release/deployment-release.identity.js";

import {
  DEPLOYMENT_RELEASE_TYPES,
  DEPLOYMENT_RELEASE_STATES,
} from "../constants/deployment-operations.constants.js";

/* -------------------------------------------------------
 * DEPLOYMENT RELEASE SERVICE
 * ----------------------------------------------------- */

class DeploymentReleaseService {
  /* -------------------------------------------------------
   * INITIALIZE RELEASE
   * ----------------------------------------------------- */

  async initialize({
    deployment,
    releaseType =
      DEPLOYMENT_RELEASE_TYPES
        .DEPLOYMENT,
    parentRelease = null,
    sourceDeployment = null,
  }) {
    this.assertDeployment(
      deployment
    );

    if (
      deployment.releaseId
    ) {
      return deployment;
    }

    const identity =
      deploymentReleaseIdentity.create({
        projectId:
          deployment.project?._id ||
          deployment.project,

        deploymentId:
          deployment._id,

        deploymentNumber:
          deployment.deploymentNumber,

        releaseType,

        parentRelease:
          parentRelease?._id ||
          parentRelease ||
          null,

        sourceDeployment:
          sourceDeployment?._id ||
          sourceDeployment ||
          deployment._id,

        createdAt:
          new Date(),
      });

    const releaseMetadata =
      this.createReleaseMetadata(
        deployment
      );

    return deploymentRepository.update(
      deployment._id,
      {
        ...identity,

        releaseMetadata,
      }
    );
  }

  /* -------------------------------------------------------
   * INITIALIZE DEPLOYMENT RELEASE
   * ----------------------------------------------------- */

  async initializeDeployment(
    deployment
  ) {
    return this.initialize({
      deployment,

      releaseType:
        DEPLOYMENT_RELEASE_TYPES
          .DEPLOYMENT,

      parentRelease:
        deployment.previousDeployment ||
        null,

      sourceDeployment:
        deployment._id,
    });
  }

  /* -------------------------------------------------------
   * INITIALIZE ROLLBACK RELEASE
   * ----------------------------------------------------- */

  async initializeRollback(
    deployment,
    targetDeployment
  ) {
    this.assertDeployment(
      deployment
    );

    this.assertDeployment(
      targetDeployment
    );

    return this.initialize({
      deployment,

      releaseType:
        DEPLOYMENT_RELEASE_TYPES
          .ROLLBACK,

      parentRelease:
        deployment.previousDeployment ||
        null,

      sourceDeployment:
        targetDeployment._id,
    });
  }

  /* -------------------------------------------------------
   * ACTIVATE RELEASE
   * ----------------------------------------------------- */

  async activate(
    deployment
  ) {
    this.assertDeployment(
      deployment
    );

    if (
      !deployment.releaseId
    ) {
      throw new Error(
        "Deployment release must be initialized before activation."
      );
    }

    return deploymentRepository.markCurrent(
      deployment._id,
      deployment.project?._id ||
        deployment.project,
      new Date()
    );
  }

  /* -------------------------------------------------------
   * FAIL RELEASE
   * ----------------------------------------------------- */

  async fail(
    deployment
  ) {
    this.assertDeployment(
      deployment
    );

    if (
      !deployment.releaseId
    ) {
      return deployment;
    }

    if (
      deployment.releaseState ===
      DEPLOYMENT_RELEASE_STATES
        .ACTIVE
    ) {
      return deployment;
    }

    return deploymentRepository
      .markReleaseFailed(
        deployment._id
      );
  }

  /* -------------------------------------------------------
   * GET PROJECT RELEASES
   * ----------------------------------------------------- */

  async getProjectReleases(
    projectId
  ) {
    return deploymentRepository
      .findReleasesByProject(
        projectId
      );
  }

  /* -------------------------------------------------------
   * GET RELEASE
   * ----------------------------------------------------- */

  async getByReleaseId(
    releaseId
  ) {
    return deploymentRepository
      .findByReleaseId(
        releaseId
      );
  }

  /* -------------------------------------------------------
   * GET CURRENT RELEASE
   * ----------------------------------------------------- */

  async getCurrent(
    projectId
  ) {
    return deploymentRepository
      .findCurrentByProject(
        projectId
      );
  }

  /* -------------------------------------------------------
   * RETENTION CANDIDATES
   * ----------------------------------------------------- */

  async getRetentionCandidates(
    projectId
  ) {
    const [
      policy,
      releases,
    ] = await Promise.all([
      deploymentPolicyService.resolve(
        projectId
      ),

      deploymentRepository
        .findReleasesByProject(
          projectId
        ),
    ]);

    const retained = [];

    const candidates = [];

    for (
      const release of
      releases
    ) {
      if (
        release.isCurrent
      ) {
        retained.push(
          release
        );

        continue;
      }

      if (
        release.releaseState ===
          DEPLOYMENT_RELEASE_STATES
            .FAILED &&
        policy.retainFailedReleases
      ) {
        retained.push(
          release
        );

        continue;
      }

      if (
        retained.length <
        policy.maxRetainedReleases
      ) {
        retained.push(
          release
        );

        continue;
      }

      candidates.push(
        release
      );
    }

    return {
      retained,

      candidates,

      policy,
    };
  }

  /* -------------------------------------------------------
   * CREATE RELEASE METADATA
   * ----------------------------------------------------- */

  createReleaseMetadata(
    deployment
  ) {
    return {
      repository:
        deployment.repository ||
        "",

      branch:
        deployment.branch ||
        "main",

      commitHash:
        deployment.commitHash ||
        "",

      commitMessage:
        deployment.commitMessage ||
        "",

      commitAuthor:
        deployment.commitAuthor ||
        "",

      deploymentMethod:
        deployment.deploymentMethod ||
        "pm2",

      processName:
        deployment.processName ||
        "",

      deployedPath:
        deployment.deployedPath ||
        "",

      buildDirectory:
        deployment.buildDirectory ||
        "",

      publishDirectory:
        deployment.publishDirectory ||
        "",

      healthCheckUrl:
        deployment.healthCheckUrl ||
        "",

      environmentSnapshot:
        Array.isArray(
          deployment.environmentSnapshot
        )
          ? deployment.environmentSnapshot
              .map(
                (entry) => ({
                  key:
                    entry?.key ||
                    "",

                  value:
                    entry?.value ||
                    "",
                })
              )
          : [],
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
        "Deployment release service requires a valid deployment."
      );
    }

    if (
      !deployment.project
    ) {
      throw new TypeError(
        "Deployment release service requires a project."
      );
    }

    if (
      !Number.isInteger(
        deployment.deploymentNumber
      ) ||
      deployment.deploymentNumber <
        1
    ) {
      throw new TypeError(
        "Deployment release service requires a valid deployment number."
      );
    }
  }
}

export {
  DeploymentReleaseService,
};

export default new DeploymentReleaseService();