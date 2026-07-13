import deploymentLogService from "../services/deployment-log.service.js";

import deploymentSocketService from "../services/deployment-socket.service.js";

import deploymentEvents from "./deployments.events.js";

function getDeploymentRoom(
  deploymentId
) {
  return `deployment:${deploymentId}`;
}

export default function deploymentSocket(
  io,
  socket
) {
  /*
  -------------------------------------------------------
  SUBSCRIBE DEPLOYMENT
  -------------------------------------------------------
  */

  socket.on(
    "deployment:subscribe",
    async (
      payload = {},
      callback
    ) => {
      try {
        const deploymentId =
          payload.deploymentId;

        if (!deploymentId) {
          throw new Error(
            "Deployment ID is required."
          );
        }

        /*
        -------------------------------------------------------
        AUTHORIZE
        -------------------------------------------------------
        */

        const deployment =
          await deploymentSocketService.authorize(
            deploymentId,
            socket.user
          );

        const room =
          getDeploymentRoom(
            deployment._id.toString()
          );

        /*
        -------------------------------------------------------
        JOIN ROOM FIRST
        -------------------------------------------------------

        Join before replay.

        New live logs emitted during replay are not lost.
        Frontend deduplicates using sequence.
        -------------------------------------------------------
        */

        await socket.join(
          room
        );

        /*
        -------------------------------------------------------
        HISTORICAL LOG REPLAY
        -------------------------------------------------------
        */

        const logs =
          await deploymentLogService
            .getByDeployment(
              deployment._id,
              {
                afterSequence:
                  payload.afterSequence ||
                  0,

                limit:
                  payload.limit ||
                  1000,
              }
            );

        socket.emit(
          "deployment:history",
          {
            deploymentId:
              deployment._id,

            logs,

            status:
              deployment.status,

            healthStatus:
              deployment.healthStatus,

            isCurrent:
              deployment.isCurrent,

            recoveryAttempted:
              deployment.recoveryAttempted,

            recoverySuccessful:
              deployment.recoverySuccessful,

            recoveryErrorMessage:
              deployment.recoveryErrorMessage,
          }
        );

        callback?.({
          success:
            true,

          deploymentId:
            deployment._id,

          room,

          logs:
            logs.length,
        });
      } catch (error) {
        callback?.({
          success:
            false,

          message:
            error.message,
        });

        socket.emit(
          "deployment:error",
          {
            message:
              error.message,
          }
        );
      }
    }
  );

  /*
  -------------------------------------------------------
  UNSUBSCRIBE DEPLOYMENT
  -------------------------------------------------------
  */

  socket.on(
    "deployment:unsubscribe",
    async (
      payload = {},
      callback
    ) => {
      try {
        const deploymentId =
          payload.deploymentId;

        if (!deploymentId) {
          throw new Error(
            "Deployment ID is required."
          );
        }

        const room =
          getDeploymentRoom(
            deploymentId
          );

        await socket.leave(
          room
        );

        callback?.({
          success:
            true,

          deploymentId,
        });
      } catch (error) {
        callback?.({
          success:
            false,

          message:
            error.message,
        });
      }
    }
  );
}

/*
-------------------------------------------------------
REGISTER DEPLOYMENT EVENT BRIDGE
-------------------------------------------------------
*/

export function registerDeploymentEventBridge(
  io
) {
  /*
  -------------------------------------------------------
  LIVE LOG
  -------------------------------------------------------
  */

  deploymentEvents.on(
    "deployment:log",
    (log) => {
      const deploymentId =
        log.deployment?.toString();

      if (!deploymentId) {
        return;
      }

      io
        .to(
          getDeploymentRoom(
            deploymentId
          )
        )
        .emit(
          "deployment:log",
          log
        );
    }
  );

  /*
  -------------------------------------------------------
  STATUS
  -------------------------------------------------------
  */

  deploymentEvents.on(
    "deployment:status",
    (data) => {
      const deploymentId =
        data.deploymentId?.toString();

      if (!deploymentId) {
        return;
      }

      io
        .to(
          getDeploymentRoom(
            deploymentId
          )
        )
        .emit(
          "deployment:status",
          data
        );
    }
  );
}