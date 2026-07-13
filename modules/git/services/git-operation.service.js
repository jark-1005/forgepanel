import gitEventService from "./git-event.service.js";

class GitOperationService {
  /*
  -------------------------------------------------------
  EXECUTE OPERATION
  -------------------------------------------------------
  */

  async execute({
    operation,
    serverId,
    projectId = null,
    handler,
  }) {
    const operationId =
      gitEventService.createOperationId();

    const startedAt =
      Date.now();

    gitEventService.started({
      operationId,

      operation,

      serverId,

      projectId,
    });

    try {
      const result =
        await handler({
          operationId,

          onStdout:
            (data) => {
              gitEventService.stdout({
                operationId,

                operation,

                serverId,

                projectId,

                data,
              });
            },

          onStderr:
            (data) => {
              gitEventService.stderr({
                operationId,

                operation,

                serverId,

                projectId,

                data,
              });
            },
        });

      if (
        result?.success ===
        false
      ) {
        const error =
          new Error(
            result.stderr ||
            result.stdout ||
            `${operation} failed.`
          );

        error.result =
          result;

        throw error;
      }

      const completedResult = {
        ...result,

        duration:
          result?.duration ??
          Date.now() -
            startedAt,
      };

      gitEventService.completed({
        operationId,

        operation,

        serverId,

        projectId,

        result:
          completedResult,
      });

      return {
        ...completedResult,

        operationId,
      };
    } catch (error) {
      gitEventService.failed({
        operationId,

        operation,

        serverId,

        projectId,

        error,
      });

      throw error;
    }
  }
}

export default new GitOperationService();