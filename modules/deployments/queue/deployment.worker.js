import projectDeploymentService from "../../projects/services/project-deployment.service.js";

import deploymentExecutionPersistence from "../../../integrations/deployment/orchestration/deployment-execution.persistence.js";

import deploymentClaimManager from "../../../integrations/deployment/recovery/deployment-claim.manager.js";

import deploymentRepository from "../repositories/deployments.repository.js";

import deploymentEvents from "../events/deployments.events.js";

import projectRepository from "../../projects/repositories/project.repository.js";

import backupsService from "../../backups/services/backups.service.js";

import deploymentReleaseService from "../services/deployment-release.service.js";

import deploymentMetricsService from "../services/deployment-metrics.service.js";

import {
  DEPLOYMENT_OPERATIONS,
} from "../constants/deployment-operations.constants.js";

/* -------------------------------------------------------
 * DEPLOYMENT WORKER
 * ----------------------------------------------------- */

class DeploymentWorker {
  /*
  -------------------------------------------------------
  EXECUTE DEPLOYMENT
  -------------------------------------------------------
  */

  async execute(
    project,
    server,
    deployment,
    queueContext = {}
  ) {
    const startedAt =
      new Date();

    let claimedDeployment =
      null;

    let deploymentError =
      null;

    let deploymentWarning =
      "";

    let projectLocked =
      false;

    let heartbeatStarted =
      false;

    let releaseInitialized =
      false;

    try {
      /*
      -------------------------------------------------------
      ATOMICALLY CLAIM DEPLOYMENT
      -------------------------------------------------------
      */

      claimedDeployment =
        await deploymentClaimManager.claim(
          deployment
        );

      if (
        !claimedDeployment
      ) {
        console.warn(
          `Deployment ${deployment._id} was not claimed because it is no longer queued.`
        );

        return {
          skipped:
            true,

          reason:
            "deployment-not-queued",
        };
      }

      /*
      -------------------------------------------------------
      USE CLAIMED SNAPSHOT
      -------------------------------------------------------
      */

      deployment =
        claimedDeployment;

      /*
      -------------------------------------------------------
      START CLAIM HEARTBEAT
      -------------------------------------------------------
      */

      await deploymentClaimManager
        .startHeartbeat(
          deployment
        );

      heartbeatStarted =
        true;

      /*
      -------------------------------------------------------
      PERSIST QUEUE IDENTITY
      -------------------------------------------------------
      */

      const queueIdentity = {};

      if (
        queueContext.queueJobId
      ) {
        queueIdentity.queueJobId =
          queueContext.queueJobId;
      }

      if (
        queueContext.idempotencyKey
      ) {
        queueIdentity.idempotencyKey =
          queueContext.idempotencyKey;
      }

      if (
        queueContext.queuedAt
      ) {
        queueIdentity.queuedAt =
          queueContext.queuedAt;
      }

      if (
        Object.keys(
          queueIdentity
        ).length >
        0
      ) {
        await deploymentRepository.update(
           deployment.organization,

    deployment.workspace,

    deployment._id,
          queueIdentity
        );

        Object.assign(
          deployment,
          queueIdentity
        );
      }

      /*
      -------------------------------------------------------
      RECORD QUEUE ATTEMPT
      -------------------------------------------------------
      */

      try {
        await deploymentMetricsService
          .recordQueueAttempt({
            deploymentId:
              deployment._id,

            projectId:
              project._id,

            serverId:
              server._id,

            attempt:
              deployment.queueAttempt ||
              1,

            dimensions: {
              operation:
                DEPLOYMENT_OPERATIONS
                  .DEPLOYMENT,

              queueJobId:
                queueContext.queueJobId ||
                "",

              idempotencyKey:
                queueContext.idempotencyKey ||
                "",
            },
          });
      } catch (metricError) {
        console.error(
          `Failed to persist queue attempt metric for deployment ${deployment._id}:`,
          metricError
        );
      }

      /*
      -------------------------------------------------------
      RECORD QUEUE WAIT DURATION
      -------------------------------------------------------
      */

      if (
        Number.isFinite(
          queueContext.queueWaitDuration
        )
      ) {
        try {
          await deploymentMetricsService
            .record({
              deploymentId:
                deployment._id,

              projectId:
                project._id,

              serverId:
                server._id,

              operation:
                DEPLOYMENT_OPERATIONS
                  .DEPLOYMENT,

              metric:
                "queue.wait.duration",

              value:
                queueContext.queueWaitDuration,

              unit:
                "ms",

              source:
                "queue",

              dimensions: {
                queueJobId:
                  queueContext.queueJobId ||
                  "",
              },
            });
        } catch (metricError) {
          console.error(
            `Failed to persist queue wait metric for deployment ${deployment._id}:`,
            metricError
          );
        }
      }

      /*
      -------------------------------------------------------
      INITIALIZE RELEASE IDENTITY
      -------------------------------------------------------
      */

      deployment =
        await deploymentReleaseService
          .initializeDeployment(
            deployment
          );

      releaseInitialized =
        true;

      /*
      -------------------------------------------------------
      EMIT RUNNING STATUS
      -------------------------------------------------------
      */

      deploymentEvents.emitStatus({
        deploymentId:
          deployment._id,

        projectId:
          project._id,

        serverId:
          server._id,

        status:
          "running",

        trigger:
          deployment.trigger ||
          "manual",

        operation:
          DEPLOYMENT_OPERATIONS
            .DEPLOYMENT,

        queueJobId:
          queueContext.queueJobId ||
          "",

        startedAt,
      });

      /*
      -------------------------------------------------------
      LOCK PROJECT
      -------------------------------------------------------
      */

      await projectRepository.update(
           deployment.organization,
    deployment.workspace,
    project._id,
        {
          deploymentLocked:
            true,

          status:
            "deploying",
        }
      );

      projectLocked =
        true;

      /*
      -------------------------------------------------------
      EXECUTE DEPLOYMENT
      -------------------------------------------------------
      */

      const execution =
        await projectDeploymentService
          .executeProjectDeploymentExecution(
            project._id,
            {
              _id:
                deployment.triggeredBy,
            }
          );

      /*
      -------------------------------------------------------
      PERSIST EXECUTION
      -------------------------------------------------------
      */

      const results =
        await deploymentExecutionPersistence
          .persist({
            deploymentId:
              deployment._id,

            projectId:
              project._id,

            serverId:
              server._id,

            execution,
          });

      /*
      -------------------------------------------------------
      PERSIST EXECUTION METRICS
      -------------------------------------------------------
      */

      try {
        await deploymentMetricsService
          .recordExecution({
            deploymentId:
              deployment._id,

            projectId:
              project._id,

            serverId:
              server._id,

            executionResult:
              results,
          });
      } catch (metricError) {
        console.error(
          `Failed to persist execution metrics for deployment ${deployment._id}:`,
          metricError
        );
      }

      /*
      -------------------------------------------------------
      CREATE SUCCESSFUL RELEASE SNAPSHOT
      -------------------------------------------------------
      */

      let releaseBackup =
        null;

      try {
        releaseBackup =
          await backupsService.createAndWait(
            {
              project:
                project._id,

              type:
                "project",

              method:
                "release-snapshot",

              filename:
                `release-${deployment.deploymentNumber}-${Date.now()}.tar.gz`,

              path:
                "/var/backups/forgepanel",

              compression:
                "tar.gz",
            },

            {
              _id:
                deployment.triggeredBy,
            }
          );

        await deploymentRepository.update(
           deployment.organization,

    deployment.workspace,

    deployment._id,
          {
            releaseBackup:
              releaseBackup._id,

            rollbackAvailable:
              true,
          }
        );

        deployment.releaseBackup =
          releaseBackup._id;

        deployment.rollbackAvailable =
          true;
      } catch (snapshotError) {
        /*
        -------------------------------------------------------
        APPLICATION IS ALREADY LIVE AND HEALTHY

        SNAPSHOT FAILURE MUST NOT MARK DEPLOYMENT FAILED
        -------------------------------------------------------
        */

        deploymentWarning =
          `Deployment succeeded, but release snapshot failed: ${snapshotError.message}`;

        deployment.releaseBackup =
          null;

        deployment.rollbackAvailable =
          false;

        await deploymentRepository.update(
            deployment.organization,

    deployment.workspace,

    deployment._id,
          {
            releaseBackup:
              null,

            rollbackAvailable:
              false,

            errorMessage:
              deploymentWarning,
          }
        );

        console.error(
          `Release snapshot failed for deployment ${deployment._id}:`,
          snapshotError
        );
      }

      /*
      -------------------------------------------------------
      FINISH TIME
      -------------------------------------------------------
      */

      const finishedAt =
        new Date();

      const duration =
        finishedAt.getTime() -
        startedAt.getTime();

      /*
      -------------------------------------------------------
      SYNC DEPLOYMENT SNAPSHOT
      -------------------------------------------------------
      */

      deployment.status =
        "success";

      deployment.finishedAt =
        finishedAt;

      deployment.duration =
        duration;

      deployment.exitCode =
        0;

      /*
      -------------------------------------------------------
      GUARDED TERMINAL SUCCESS
      -------------------------------------------------------
      */

      const completedDeployment =
        await deploymentClaimManager
          .complete(
            deployment,
            {
              status:
                "success",

              healthStatus:
                deployment.healthStatus ||
                "skipped",

              releaseBackup:
                deployment.releaseBackup ||
                null,

              rollbackAvailable:
                Boolean(
                  deployment.releaseBackup
                ),

              exitCode:
                0,

              finishedAt,

              duration,

              errorMessage:
                deploymentWarning,
            }
          );

      heartbeatStarted =
        false;

      if (
        !completedDeployment
      ) {
        throw new Error(
          "Deployment success state could not be committed because claim ownership changed."
        );
      }

      deployment =
        completedDeployment;

      /*
      -------------------------------------------------------
      ACTIVATE RELEASE
      -------------------------------------------------------
      */

      try {
        const currentDeployment =
          await deploymentReleaseService
            .activate(
              deployment
            );

        if (
          !currentDeployment
        ) {
          throw new Error(
            "Deployment release activation returned no deployment."
          );
        }

        deployment =
          currentDeployment;

        deployment.isCurrent =
          true;
      } catch (error) {
        /*
        -------------------------------------------------------
        APPLICATION IS ALREADY LIVE

        DO NOT FAIL DEPLOYMENT BECAUSE RELEASE METADATA
        ACTIVATION FAILED
        -------------------------------------------------------
        */

        console.error(
          `Deployment ${deployment._id} is live but release activation failed:`,
          error
        );

        const activationWarning =
          `Application deployed successfully, but current release tracking failed: ${error.message}`;

        deploymentWarning =
          deploymentWarning
            ? `${deploymentWarning} ${activationWarning}`
            : activationWarning;

        await deploymentRepository.update(
          deployment.organization,

    deployment.workspace,

    deployment._id,
          {
            errorMessage:
              deploymentWarning,
          }
        );
      }

      /*
      -------------------------------------------------------
      UPDATE PROJECT
      -------------------------------------------------------
      */

      await projectRepository.update(
           deployment.organization,
    deployment.workspace,
    project._id,
        {
          status:
            "running",

          lastDeployment:
            finishedAt,

          lastSuccessfulDeployment:
            finishedAt,

          lastBuildStatus:
            "success",
        }
      );

      /*
      -------------------------------------------------------
      EMIT SUCCESS STATUS
      -------------------------------------------------------
      */

      deploymentEvents.emitStatus({
        deploymentId:
          deployment._id,

        projectId:
          project._id,

        serverId:
          server._id,

        status:
          "success",

        trigger:
          deployment.trigger ||
          "manual",

        operation:
          DEPLOYMENT_OPERATIONS
            .DEPLOYMENT,

        queueJobId:
          queueContext.queueJobId ||
          "",

        releaseId:
          deployment.releaseId ||
          "",

        releaseState:
          deployment.releaseState ||
          "",

        healthStatus:
          deployment.healthStatus ||
          "skipped",

        isCurrent:
          deployment.isCurrent ||
          false,

        finishedAt,

        duration,
      });

      return results;
    } catch (error) {
      deploymentError =
        error;

      const failedExecutionResult =
        error &&
        error.errors &&
        typeof error.errors ===
          "object" &&
        !Array.isArray(
          error.errors
        )
          ? error.errors
              .deploymentExecution
          : null;

      /*
      -------------------------------------------------------
      PERSIST FAILED EXECUTION
      -------------------------------------------------------
      */

      if (
        claimedDeployment &&
        failedExecutionResult
      ) {
        try {
          await deploymentExecutionPersistence
            .persistExecutionResult({
              deploymentId:
                deployment._id,

              projectId:
                project._id,

              serverId:
                server._id,

              executionResult:
                failedExecutionResult,
            });
        } catch (persistenceError) {
          console.error(
            `Failed to persist deployment execution failure ${deployment._id}:`,
            persistenceError
          );
        }

        /*
        -------------------------------------------------------
        PERSIST FAILED EXECUTION METRICS
        -------------------------------------------------------
        */

        try {
          await deploymentMetricsService
            .recordExecution({
              deploymentId:
                deployment._id,

              projectId:
                project._id,

              serverId:
                server._id,

              executionResult:
                failedExecutionResult,
            });
        } catch (metricError) {
          console.error(
            `Failed to persist failed execution metrics for deployment ${deployment._id}:`,
            metricError
          );
        }
      }

      /*
      -------------------------------------------------------
      ONLY FAIL CLAIMED DEPLOYMENT
      -------------------------------------------------------
      */

      if (
        claimedDeployment
      ) {
        const finishedAt =
          new Date();

        const duration =
          finishedAt.getTime() -
          startedAt.getTime();

        /*
        -------------------------------------------------------
        SYNC DEPLOYMENT
        -------------------------------------------------------
        */

        deployment.status =
          "failed";

        deployment.finishedAt =
          finishedAt;

        deployment.duration =
          duration;

        deployment.exitCode =
          1;

        /*
        -------------------------------------------------------
        GUARDED TERMINAL FAILURE
        -------------------------------------------------------
        */

        let failedDeployment =
          null;

        if (
          deployment.claimToken
        ) {
          failedDeployment =
            await deploymentClaimManager
              .complete(
                deployment,
                {
                  status:
                    "failed",

                  healthStatus:
                    deployment.healthStatus ===
                    "unhealthy"
                      ? "unhealthy"
                      : deployment.healthStatus ||
                        "pending",

                  exitCode:
                    1,

                  errorMessage:
                    error.message ||
                    "Deployment failed.",

                  finishedAt,

                  duration,
                }
              );

          heartbeatStarted =
            false;
        }

        if (
          !failedDeployment
        ) {
          console.error(
            `Deployment ${deployment._id} failure state was not committed because claim ownership changed.`
          );
        } else {
          deployment =
            failedDeployment;
        }

        /*
        -------------------------------------------------------
        MARK RELEASE FAILED
        -------------------------------------------------------
        */

        if (
          releaseInitialized
        ) {
          try {
            const failedRelease =
              await deploymentReleaseService
                .fail(
                  deployment
                );

            if (
              failedRelease
            ) {
              deployment =
                failedRelease;
            }
          } catch (releaseError) {
            console.error(
              `Failed to mark release failed for deployment ${deployment._id}:`,
              releaseError
            );
          }
        }

        /*
        -------------------------------------------------------
        UPDATE PROJECT FAILURE
        -------------------------------------------------------
        */

        await projectRepository.update(
              deployment.organization,
    deployment.workspace,
    project._id,
          {
            status:
              "errored",

            lastDeployment:
              finishedAt,

            lastBuildStatus:
              "failed",
          }
        );

        /*
        -------------------------------------------------------
        EMIT FAILED STATUS
        -------------------------------------------------------
        */

        deploymentEvents.emitStatus({
          deploymentId:
            deployment._id,

          projectId:
            project._id,

          serverId:
            server._id,

          status:
            "failed",

          trigger:
            deployment.trigger ||
            "manual",

          operation:
            DEPLOYMENT_OPERATIONS
              .DEPLOYMENT,

          queueJobId:
            queueContext.queueJobId ||
            "",

          releaseId:
            deployment.releaseId ||
            "",

          releaseState:
            deployment.releaseState ||
            "",

          healthStatus:
            deployment.healthStatus ||
            "pending",

          errorMessage:
            error.message ||
            "Deployment failed.",

          finishedAt,

          duration,
        });
      }

      throw error;
    } finally {
      /*
      -------------------------------------------------------
      STOP HEARTBEAT
      -------------------------------------------------------
      */

      if (
        heartbeatStarted &&
        deployment?._id
      ) {
        deploymentClaimManager
          .stopHeartbeat(
            deployment._id
          );
      }

      /*
      -------------------------------------------------------
      UNLOCK PROJECT
      -------------------------------------------------------
      */

      if (
        projectLocked
      ) {
        try {
          await projectRepository.update(
               deployment.organization,
    deployment.workspace,
    project._id,
            {
              deploymentLocked:
                false,
            }
          );
        } catch (unlockError) {
          console.error(
            `Failed to unlock project ${project._id}:`,
            unlockError
          );

          if (
            !deploymentError
          ) {
            throw unlockError;
          }
        }
      }
    }
  }
}

export default new DeploymentWorker();