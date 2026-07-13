import crypto from "node:crypto";

import {
  DEPLOYMENT_RELEASE_TYPES,
  DEPLOYMENT_RELEASE_TYPE_VALUES,
  DEPLOYMENT_RELEASE_STATES,
  DEPLOYMENT_RELEASE_STATE_VALUES,
} from "../../../modules/deployments/constants/deployment-operations.constants.js";

/* -------------------------------------------------------
 * DEPLOYMENT RELEASE IDENTITY
 * ----------------------------------------------------- */

class DeploymentReleaseIdentity {
  /* -------------------------------------------------------
   * CREATE RELEASE IDENTITY
   * ----------------------------------------------------- */

  create({
    projectId,
    deploymentId,
    deploymentNumber,
    releaseType =
      DEPLOYMENT_RELEASE_TYPES
        .DEPLOYMENT,
    parentRelease = null,
    sourceDeployment = null,
    createdAt = new Date(),
  }) {
    this.assertProjectId(
      projectId
    );

    this.assertDeploymentId(
      deploymentId
    );

    this.assertDeploymentNumber(
      deploymentNumber
    );

    this.assertReleaseType(
      releaseType
    );

    const normalizedCreatedAt =
      this.normalizeDate(
        createdAt,
        "Release creation timestamp"
      );

    return {
      releaseId:
        this.createReleaseId({
          projectId,
          deploymentId,
          deploymentNumber,
          releaseType,
        }),

      releaseSequence:
        deploymentNumber,

      releaseType,

      releaseState:
        DEPLOYMENT_RELEASE_STATES
          .PENDING,

      parentRelease:
        parentRelease ||
        null,

      sourceDeployment:
        sourceDeployment ||
        deploymentId,

      releaseCreatedAt:
        normalizedCreatedAt,

      releaseActivatedAt:
        null,

      releaseRetiredAt:
        null,
    };
  }

  /* -------------------------------------------------------
   * CREATE RELEASE ID
   * ----------------------------------------------------- */

  createReleaseId({
    projectId,
    deploymentId,
    deploymentNumber,
    releaseType,
  }) {
    const identity =
      [
        projectId.toString(),

        deploymentId.toString(),

        String(
          deploymentNumber
        ),

        releaseType,
      ].join(":");

    const digest =
      crypto
        .createHash(
          "sha256"
        )
        .update(
          identity
        )
        .digest(
          "hex"
        )
        .slice(
          0,
          16
        );

    return [
      "release",

      deploymentNumber,

      releaseType,

      digest,
    ].join("-");
  }

  /* -------------------------------------------------------
   * ACTIVATE RELEASE
   * ----------------------------------------------------- */

  activate(
    release,
    activatedAt = new Date()
  ) {
    this.assertRelease(
      release
    );

    const timestamp =
      this.normalizeDate(
        activatedAt,
        "Release activation timestamp"
      );

    return {
      ...release,

      releaseState:
        DEPLOYMENT_RELEASE_STATES
          .ACTIVE,

      releaseActivatedAt:
        timestamp,

      releaseRetiredAt:
        null,
    };
  }

  /* -------------------------------------------------------
   * RETIRE RELEASE
   * ----------------------------------------------------- */

  retire(
    release,
    retiredAt = new Date()
  ) {
    this.assertRelease(
      release
    );

    const timestamp =
      this.normalizeDate(
        retiredAt,
        "Release retirement timestamp"
      );

    return {
      ...release,

      releaseState:
        DEPLOYMENT_RELEASE_STATES
          .RETIRED,

      releaseRetiredAt:
        timestamp,
    };
  }

  /* -------------------------------------------------------
   * FAIL RELEASE
   * ----------------------------------------------------- */

  fail(release) {
    this.assertRelease(
      release
    );

    return {
      ...release,

      releaseState:
        DEPLOYMENT_RELEASE_STATES
          .FAILED,
    };
  }

  /* -------------------------------------------------------
   * ASSERT RELEASE
   * ----------------------------------------------------- */

  assertRelease(release) {
    if (
      !release ||
      typeof release !==
        "object" ||
      Array.isArray(
        release
      )
    ) {
      throw new TypeError(
        "Deployment release identity requires a valid release."
      );
    }

    if (
      !release.releaseId ||
      !String(
        release.releaseId
      ).trim()
    ) {
      throw new TypeError(
        "Deployment release identity requires a release ID."
      );
    }

    if (
      !DEPLOYMENT_RELEASE_STATE_VALUES
        .includes(
          release.releaseState
        )
    ) {
      throw new TypeError(
        "Deployment release identity contains an invalid release state."
      );
    }
  }

  /* -------------------------------------------------------
   * ASSERT PROJECT ID
   * ----------------------------------------------------- */

  assertProjectId(projectId) {
    if (!projectId) {
      throw new TypeError(
        "Deployment release identity requires a project ID."
      );
    }
  }

  /* -------------------------------------------------------
   * ASSERT DEPLOYMENT ID
   * ----------------------------------------------------- */

  assertDeploymentId(
    deploymentId
  ) {
    if (!deploymentId) {
      throw new TypeError(
        "Deployment release identity requires a deployment ID."
      );
    }
  }

  /* -------------------------------------------------------
   * ASSERT DEPLOYMENT NUMBER
   * ----------------------------------------------------- */

  assertDeploymentNumber(
    deploymentNumber
  ) {
    if (
      !Number.isInteger(
        deploymentNumber
      ) ||
      deploymentNumber < 1
    ) {
      throw new TypeError(
        "Deployment release identity requires a positive deployment number."
      );
    }
  }

  /* -------------------------------------------------------
   * ASSERT RELEASE TYPE
   * ----------------------------------------------------- */

  assertReleaseType(
    releaseType
  ) {
    if (
      !DEPLOYMENT_RELEASE_TYPE_VALUES
        .includes(
          releaseType
        )
    ) {
      throw new TypeError(
        "Deployment release identity contains an invalid release type."
      );
    }
  }

  /* -------------------------------------------------------
   * NORMALIZE DATE
   * ----------------------------------------------------- */

  normalizeDate(
    value,
    label
  ) {
    const date =
      value instanceof Date
        ? new Date(
            value.getTime()
          )
        : new Date(
            value
          );

    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      throw new TypeError(
        `${label} is invalid.`
      );
    }

    return date;
  }
}

const deploymentReleaseIdentity =
  new DeploymentReleaseIdentity();

export {
  DeploymentReleaseIdentity,
};

export default deploymentReleaseIdentity;