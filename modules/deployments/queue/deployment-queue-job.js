import crypto from "node:crypto";

import {
  DEPLOYMENT_OPERATION_VALUES,
  DEPLOYMENT_OPERATIONS,
} from "../constants/deployment-operations.constants.js";

/* -------------------------------------------------------
 * DEPLOYMENT QUEUE JOB
 * ----------------------------------------------------- */

class DeploymentQueueJob {
  /* -------------------------------------------------------
   * CREATE
   * ----------------------------------------------------- */

  create({
    deploymentId,
    projectId,
    serverId,
    operation =
      DEPLOYMENT_OPERATIONS
        .DEPLOYMENT,
    handler,
    queuedAt =
      new Date(),
    queueJobId = null,
    idempotencyKey = null,
  }) {
    this.assertIdentifier(
      deploymentId,
      "deployment ID"
    );

    this.assertIdentifier(
      projectId,
      "project ID"
    );

    this.assertIdentifier(
      serverId,
      "server ID"
    );

    this.assertOperation(
      operation
    );

    if (
      typeof handler !==
        "function"
    ) {
      throw new TypeError(
        "Deployment queue job requires a handler."
      );
    }

    const normalizedQueuedAt =
      this.normalizeDate(
        queuedAt
      );

    const normalizedDeploymentId =
      deploymentId.toString();

    const normalizedProjectId =
      projectId.toString();

    const normalizedServerId =
      serverId.toString();

    const resolvedQueueJobId =
      queueJobId ||
      this.createQueueJobId({
        deploymentId:
          normalizedDeploymentId,

        projectId:
          normalizedProjectId,

        operation,
      });

    const resolvedIdempotencyKey =
      idempotencyKey ||
      this.createIdempotencyKey({
        deploymentId:
          normalizedDeploymentId,

        projectId:
          normalizedProjectId,

        operation,
      });

    return Object.freeze({
      deploymentId:
        normalizedDeploymentId,

      projectId:
        normalizedProjectId,

      serverId:
        normalizedServerId,

      operation,

      handler,

      queuedAt:
        normalizedQueuedAt,

      queueJobId:
        resolvedQueueJobId,

      idempotencyKey:
        resolvedIdempotencyKey,
    });
  }

  /* -------------------------------------------------------
   * CREATE QUEUE JOB ID
   * ----------------------------------------------------- */

  createQueueJobId({
    deploymentId,
    projectId,
    operation,
  }) {
    return [
      "deployment-job",

      operation,

      projectId,

      deploymentId,

      crypto
        .randomBytes(
          8
        )
        .toString(
          "hex"
        ),
    ].join("-");
  }

  /* -------------------------------------------------------
   * CREATE IDEMPOTENCY KEY
   * ----------------------------------------------------- */

  createIdempotencyKey({
    deploymentId,
    projectId,
    operation,
  }) {
    const identity =
      [
        operation,

        projectId,

        deploymentId,
      ].join(":");

    return crypto
      .createHash(
        "sha256"
      )
      .update(
        identity
      )
      .digest(
        "hex"
      );
  }

  /* -------------------------------------------------------
   * ASSERT IDENTIFIER
   * ----------------------------------------------------- */

  assertIdentifier(
    value,
    label
  ) {
    if (
      !value ||
      !String(
        value
      ).trim()
    ) {
      throw new TypeError(
        `Deployment queue job requires a ${label}.`
      );
    }
  }

  /* -------------------------------------------------------
   * ASSERT OPERATION
   * ----------------------------------------------------- */

  assertOperation(
    operation
  ) {
    if (
      !DEPLOYMENT_OPERATION_VALUES
        .includes(
          operation
        )
    ) {
      throw new TypeError(
        "Deployment queue job contains an invalid operation."
      );
    }
  }

  /* -------------------------------------------------------
   * NORMALIZE DATE
   * ----------------------------------------------------- */

  normalizeDate(
    value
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
        "Deployment queue job queued timestamp is invalid."
      );
    }

    return date;
  }
}

const deploymentQueueJob =
  new DeploymentQueueJob();

export {
  DeploymentQueueJob,
};

export default deploymentQueueJob;