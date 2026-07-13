import deploymentLogRepository from "../repositories/deployment-log.repository.js";

import deploymentEvents from "../events/deployments.events.js";

class DeploymentLogService {
  /*
  -------------------------------------------------------
  CREATE LOG
  -------------------------------------------------------
  */

  async create(
    deploymentId,
    projectId,
    serverId,
    data
  ) {
    const sequence =
      await deploymentLogRepository
        .getNextSequence(
          deploymentId
        );

    const log =
      await deploymentLogRepository.create({
        deployment:
          deploymentId,

        project:
          projectId,

        server:
          serverId,

        sequence,

        level:
          data.level ||
          "info",

        step:
          data.step ||
          "",

        message:
          data.message,
        metadata:
          data.metadata ??
          null,
        command:
          data.command ||
          "",

        stdout:
          data.stdout ||
          "",

        stderr:
          data.stderr ||
          "",

        success:
          data.success ??
          null,

        exitCode:
          data.exitCode ??
          null,

        duration:
          data.duration ||
          0,
      });

    /*
    -------------------------------------------------------
    EMIT LIVE LOG
    -------------------------------------------------------
    */

    deploymentEvents.emitLog(
      log.toObject()
    );

    return log;
  }

  /*
  -------------------------------------------------------
  INFO
  -------------------------------------------------------
  */

  async info(
    deploymentId,
    projectId,
    serverId,
    message,
    step = ""
  ) {
    return this.create(
      deploymentId,
      projectId,
      serverId,
      {
        level:
          "info",

        message,

        step,
      }
    );
  }

  /*
  -------------------------------------------------------
  WARNING
  -------------------------------------------------------
  */

  async warning(
    deploymentId,
    projectId,
    serverId,
    message,
    step = ""
  ) {
    return this.create(
      deploymentId,
      projectId,
      serverId,
      {
        level:
          "warning",

        message,

        step,
      }
    );
  }

  /*
  -------------------------------------------------------
  ERROR
  -------------------------------------------------------
  */

  async error(
    deploymentId,
    projectId,
    serverId,
    message,
    step = ""
  ) {
    return this.create(
      deploymentId,
      projectId,
      serverId,
      {
        level:
          "error",

        message,

        step,
      }
    );
  }

  /*
  -------------------------------------------------------
  SUCCESS
  -------------------------------------------------------
  */

  async success(
    deploymentId,
    projectId,
    serverId,
    message,
    step = ""
  ) {
    return this.create(
      deploymentId,
      projectId,
      serverId,
      {
        level:
          "success",

        message,

        step,
      }
    );
  }

  /*
  -------------------------------------------------------
  COMMAND
  -------------------------------------------------------
  */

  async command(
    deploymentId,
    projectId,
    serverId,
    command,
    result,
    step = ""
  ) {
    return this.create(
      deploymentId,
      projectId,
      serverId,
      {
        level:
          "command",

        step,

        message:
          command,

        command,

        stdout:
          result.stdout ||
          "",

        stderr:
          result.stderr ||
          "",

        success:
          result.success,

        exitCode:
          result.code ??
          null,

        duration:
          result.duration ||
          0,
      }
    );
  }

  /*
  -------------------------------------------------------
  STDOUT
  -------------------------------------------------------
  */

  async stdout(
    deploymentId,
    projectId,
    serverId,
    message,
    step = ""
  ) {
    return this.create(
      deploymentId,
      projectId,
      serverId,
      {
        level:
          "stdout",

        message,

        stdout:
          message,

        step,
      }
    );
  }

  /*
  -------------------------------------------------------
  STDERR
  -------------------------------------------------------
  */

  async stderr(
    deploymentId,
    projectId,
    serverId,
    message,
    step = ""
  ) {
    return this.create(
      deploymentId,
      projectId,
      serverId,
      {
        level:
          "stderr",

        message,

        stderr:
          message,

        step,
      }
    );
  }

  /*
  -------------------------------------------------------
  GET LOGS
  -------------------------------------------------------
  */

  async getByDeployment(
    deploymentId,
    options = {}
  ) {
    return deploymentLogRepository
      .findByDeployment(
        deploymentId,
        options
      );
  }
}

export default new DeploymentLogService();
