import rollbackEngine from "../../../integrations/deployment/recovery/deployment-rollback.engine.js";

import deploymentExecutionPersistence from "../../../integrations/deployment/orchestration/deployment-execution.persistence.js";

import deploymentClaimManager from "../../../integrations/deployment/recovery/deployment-claim.manager.js";

import deploymentEvents from "../events/deployments.events.js";

import projectRepository from "../../projects/repositories/project.repository.js";

import deploymentReleaseService from "../services/deployment-release.service.js";

import deploymentMetricsService from "../services/deployment-metrics.service.js";

import {
  DEPLOYMENT_OPERATIONS,
} from "../constants/deployment-operations.constants.js";

/* -------------------------------------------------------
 * ROLLBACK WORKER
 * ----------------------------------------------------- */

class RollbackWorker {
  /*
  -------------------------------------------------------
  EXECUTE ROLLBACK
  -------------------------------------------------------
  */

  async execute(
    project,
    server,
    deployment,
    backup,
    previousDeployment,
    queueContext = {}
  ) {
    const startedAt =
      new Date();

    let claimedDeployment =
      null;

    let projectLocked =
      false;

    let deploymentError =
      null;

    let heartbeatStarted =
      false;

    let releaseInitialized =
      false;

    try {
      /*
      -------------------------------------------------------
      ATOMICALLY CLAIM ROLLBACK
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
          `Rollback deployment ${deployment._id} was not claimed because it is no longer queued.`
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
      SYNC ROLLBACK RELATIONSHIPS
      -------------------------------------------------------
      */

      deployment.rollbackDeployment =
        claimedDeployment
          .rollbackDeployment ||
        deployment.rollbackDeployment;

      deployment.previousDeployment =
        claimedDeployment
          .previousDeployment ||
        previousDeployment?._id ||
        previousDeployment;

      deployment.rollbackBackup =
        claimedDeployment
          .rollbackBackup ||
        backup?._id ||
        backup;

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
                  .ROLLBACK,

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
          `Failed to persist rollback queue attempt metric for deployment ${deployment._id}:`,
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
                  .ROLLBACK,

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
            `Failed to persist rollback queue wait metric for deployment ${deployment._id}:`,
            metricError
          );
        }
      }

      /*
      -------------------------------------------------------
      INITIALIZE ROLLBACK RELEASE
      -------------------------------------------------------
      */

      deployment =
        await deploymentReleaseService
          .initializeRollback(
            deployment,
            previousDeployment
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
          "rollback",

        operation:
          DEPLOYMENT_OPERATIONS
            .ROLLBACK,

        queueJobId:
          queueContext.queueJobId ||
          "",

        releaseId:
          deployment.releaseId ||
          "",

        rollbackDeployment:
          deployment.rollbackDeployment,

        previousDeployment:
          deployment.previousDeployment,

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
      EXECUTE ROLLBACK TRANSACTION
      -------------------------------------------------------
      */

      const execution =
        await rollbackEngine.execute(
          project,
          server,
          deployment,
          backup,
          previousDeployment
        );

      /*
      -------------------------------------------------------
      PERSIST ROLLBACK EXECUTION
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
      RECORD EXECUTION METRICS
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
          `Failed to persist rollback execution metrics for deployment ${deployment._id}:`,
          metricError
        );
      }

      /*
      -------------------------------------------------------
      SYNC RECOVERY STATE
      -------------------------------------------------------
      */

      const executionRecovery =
        results?.recovery ||
        null;

      if (
        executionRecovery
      ) {
        deployment.recoveryAttempted =
          Boolean(
            executionRecovery.attempted
          );

        deployment.recoverySuccessful =
          Boolean(
            executionRecovery.successful
          );

        deployment.recoveryErrorMessage =
          executionRecovery.error
            ?.message ||
          "";

        deployment.recoveryStartedAt =
          executionRecovery.startedAt ||
          null;

        deployment.recoveryFinishedAt =
          executionRecovery.finishedAt ||
          null;

        deployment.recoveryDuration =
          executionRecovery.durationMs ||
          0;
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

              recoveryAttempted:
                deployment.recoveryAttempted ||
                false,

              recoverySuccessful:
                deployment.recoverySuccessful ||
                false,

              recoveryErrorMessage:
                deployment.recoveryErrorMessage ||
                "",

              recoveryStartedAt:
                deployment.recoveryStartedAt ||
                null,

              recoveryFinishedAt:
                deployment.recoveryFinishedAt ||
                null,

              recoveryDuration:
                deployment.recoveryDuration ||
                0,

              exitCode:
                0,

              finishedAt,

              duration,

              rollbackAvailable:
                false,

              errorMessage:
                "",
            }
          );

      heartbeatStarted =
        false;

      if (
        !completedDeployment
      ) {
        throw new Error(
          "Rollback success state could not be committed because claim ownership changed."
        );
      }

      deployment =
        completedDeployment;

      /*
      -------------------------------------------------------
      ACTIVATE ROLLBACK RELEASE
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
            "Rollback release activation returned no deployment."
          );
        }

        deployment =
          currentDeployment;

        deployment.isCurrent =
          true;
      } catch (error) {
        console.error(
          `Rollback deployment ${deployment._id} is live but release activation failed:`,
          error
        );

        await deploymentReleaseService
          .fail(
            deployment
          )
          .catch(
            (releaseError) => {
              console.error(
                `Failed to update rollback release state ${deployment._id}:`,
                releaseError
              );
            }
          );
      }

      /*
      -------------------------------------------------------
      UPDATE PROJECT SUCCESS STATE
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
          "rollback",

        operation:
          DEPLOYMENT_OPERATIONS
            .ROLLBACK,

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

        rollbackDeployment:
          deployment.rollbackDeployment,

        previousDeployment:
          deployment.previousDeployment,

        recoveryAttempted:
          deployment.recoveryAttempted ||
          false,

        recoverySuccessful:
          deployment.recoverySuccessful ||
          false,

        recoveryStartedAt:
          deployment.recoveryStartedAt ||
          null,

        recoveryFinishedAt:
          deployment.recoveryFinishedAt ||
          null,

        recoveryDuration:
          deployment.recoveryDuration ||
          0,

        finishedAt,

        duration,
      });

      return results;
    } catch (error) {
      deploymentError =
        error;

      /*
      -------------------------------------------------------
      RESOLVE FAILED ROLLBACK EXECUTION
      -------------------------------------------------------
      */

      const failedExecutionResult =
        error &&
        error.rollbackExecution &&
        typeof error.rollbackExecution ===
          "object" &&
        !Array.isArray(
          error.rollbackExecution
        )
          ? error.rollbackExecution
          : null;

      /*
      -------------------------------------------------------
      PERSIST FAILED ROLLBACK EXECUTION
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
            `Failed to persist rollback execution failure ${deployment._id}:`,
            persistenceError
          );
        }

        /*
        -------------------------------------------------------
        RECORD FAILED EXECUTION METRICS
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
            `Failed to persist failed rollback metrics for deployment ${deployment._id}:`,
            metricError
          );
        }

        /*
        -------------------------------------------------------
        SYNC FAILURE RECOVERY STATE
        -------------------------------------------------------
        */

        const recovery =
          failedExecutionResult.recovery ||
          null;

        if (
          recovery
        ) {
          deployment.recoveryAttempted =
            Boolean(
              recovery.attempted
            );

          deployment.recoverySuccessful =
            Boolean(
              recovery.successful
            );

          deployment.recoveryErrorMessage =
            recovery.error?.message ||
            "";

          deployment.recoveryStartedAt =
            recovery.startedAt ||
            null;

          deployment.recoveryFinishedAt =
            recovery.finishedAt ||
            null;

          deployment.recoveryDuration =
            recovery.durationMs ||
            0;
        }
      }

      /*
      -------------------------------------------------------
      ONLY FAIL CLAIMED ROLLBACK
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

                  recoveryAttempted:
                    deployment.recoveryAttempted ||
                    false,

                  recoverySuccessful:
                    deployment.recoverySuccessful ||
                    false,

                  recoveryErrorMessage:
                    deployment.recoveryErrorMessage ||
                    "",

                  recoveryStartedAt:
                    deployment.recoveryStartedAt ||
                    null,

                  recoveryFinishedAt:
                    deployment.recoveryFinishedAt ||
                    null,

                  recoveryDuration:
                    deployment.recoveryDuration ||
                    0,

                  exitCode:
                    1,

                  finishedAt,

                  duration,

                  errorMessage:
                    error.message ||
                    "Rollback failed.",
                }
              );

          heartbeatStarted =
            false;
        }

        if (
          failedDeployment
        ) {
          deployment =
            failedDeployment;
        } else {
          console.error(
            `Rollback deployment ${deployment._id} failure state was not committed because claim ownership changed.`
          );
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
              `Failed to mark rollback release failed for deployment ${deployment._id}:`,
              releaseError
            );
          }
        }

        /*
        -------------------------------------------------------
        PROJECT STATE
        -------------------------------------------------------
        */

        if (
          deployment.recoveryAttempted &&
          deployment.recoverySuccessful
        ) {
          await projectRepository.update(
          deployment.organization,
    deployment.workspace,
    project._id,
            {
              status:
                "running",

              lastDeployment:
                finishedAt,

              lastBuildStatus:
                "failed",
            }
          );
        } else {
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
        }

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
            "rollback",

          operation:
            DEPLOYMENT_OPERATIONS
              .ROLLBACK,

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

          recoveryAttempted:
            deployment.recoveryAttempted ||
            false,

          recoverySuccessful:
            deployment.recoverySuccessful ||
            false,

          recoveryErrorMessage:
            deployment.recoveryErrorMessage ||
            "",

          recoveryStartedAt:
            deployment.recoveryStartedAt ||
            null,

          recoveryFinishedAt:
            deployment.recoveryFinishedAt ||
            null,

          recoveryDuration:
            deployment.recoveryDuration ||
            0,

          rollbackDeployment:
            deployment.rollbackDeployment,

          previousDeployment:
            deployment.previousDeployment,

          errorMessage:
            error.message ||
            "Rollback failed.",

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

export default new RollbackWorker();