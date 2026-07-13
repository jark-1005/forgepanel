import crypto from "crypto";

import gitEvents from "../events/git.events.js";

class GitEventService {
  /*
  -------------------------------------------------------
  CREATE OPERATION ID
  -------------------------------------------------------
  */

  createOperationId() {
    return crypto
      .randomBytes(16)
      .toString("hex");
  }

  /*
  -------------------------------------------------------
  STARTED
  -------------------------------------------------------
  */

  started({
    operationId,
    operation,
    serverId,
    projectId = null,
  }) {
    gitEvents.emitStarted({
      operationId,

      operation,

      serverId:
        serverId?.toString(),

      projectId:
        projectId
          ? projectId.toString()
          : null,

      timestamp:
        new Date(),
    });
  }

  /*
  -------------------------------------------------------
  STDOUT
  -------------------------------------------------------
  */

  stdout({
    operationId,
    operation,
    serverId,
    projectId = null,
    data,
  }) {
    gitEvents.emitStdout({
      operationId,

      operation,

      serverId:
        serverId?.toString(),

      projectId:
        projectId
          ? projectId.toString()
          : null,

      data:
        String(
          data ?? ""
        ),

      timestamp:
        new Date(),
    });
  }

  /*
  -------------------------------------------------------
  STDERR
  -------------------------------------------------------
  */

  stderr({
    operationId,
    operation,
    serverId,
    projectId = null,
    data,
  }) {
    gitEvents.emitStderr({
      operationId,

      operation,

      serverId:
        serverId?.toString(),

      projectId:
        projectId
          ? projectId.toString()
          : null,

      data:
        String(
          data ?? ""
        ),

      timestamp:
        new Date(),
    });
  }

  /*
  -------------------------------------------------------
  COMPLETED
  -------------------------------------------------------
  */

  completed({
    operationId,
    operation,
    serverId,
    projectId = null,
    result,
  }) {
    gitEvents.emitCompleted({
      operationId,

      operation,

      serverId:
        serverId?.toString(),

      projectId:
        projectId
          ? projectId.toString()
          : null,

      success:
        result?.success ??
        true,

      code:
        result?.code ??
        result?.exitCode ??
        0,

      duration:
        result?.duration ??
        0,

      timestamp:
        new Date(),
    });
  }

  /*
  -------------------------------------------------------
  FAILED
  -------------------------------------------------------
  */

  failed({
    operationId,
    operation,
    serverId,
    projectId = null,
    error,
  }) {
    gitEvents.emitFailed({
      operationId,

      operation,

      serverId:
        serverId?.toString(),

      projectId:
        projectId
          ? projectId.toString()
          : null,

      message:
        error?.message ||
        "Git operation failed.",

      timestamp:
        new Date(),
    });
  }
}

export default new GitEventService();