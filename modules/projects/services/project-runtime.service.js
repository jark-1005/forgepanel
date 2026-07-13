import projectRepository from "../repositories/project.repository.js";
import serverRepository from "../../servers/repositories/server.repository.js";

import pm2Manager from "../../../integrations/pm2/pm2.manager.js";
import sshManager from "../../../integrations/ssh/ssh.manager.js";

import AppError from "../../../utils/AppError.js";

import projectRuntimeConfig from "../config/project-runtime.config.js";

import {
  PROJECT_RUNTIME_ACTIONS,
  PROJECT_RUNTIME_DEPLOYMENT_TYPES,
  PROJECT_RUNTIME_LOG_TYPES,
  PROJECT_RUNTIME_PROJECT_STATUS,
  PROJECT_RUNTIME_STATUS,
} from "../constants/project-runtime.constants.js";

import {
  parseProjectRuntimeProcess,
  createMissingProjectRuntime,
} from "../parsers/project-runtime.parser.js";

/* -------------------------------------------------------
 * PROJECT RUNTIME SERVICE
 * ----------------------------------------------------- */

class ProjectRuntimeService {
  /* -------------------------------------------------------
   * SHELL ESCAPE
   * ----------------------------------------------------- */

  escapeShellArgument(value) {
    return `'${String(value).replace(
      /'/g,
      `'\\''`
    )}'`;
  }

  /* -------------------------------------------------------
   * LOAD OWNED PROJECT AND SERVER
   * ----------------------------------------------------- */

  async getRuntimeContext(
    projectId,
    currentUser
  ) {
    if (!currentUser?._id) {
      throw new AppError(
        "Authentication required.",
        401
      );
    }

    const project =
      await projectRepository.findById(
        projectId
      );

    if (!project) {
      throw new AppError(
        "Project not found.",
        404
      );
    }

    if (
      !project.createdBy ||
      project.createdBy.toString() !==
        currentUser._id.toString()
    ) {
      throw new AppError(
        "You do not have access to this project.",
        403
      );
    }

    const server =
      await serverRepository.findByIdWithCredentials(
        project.server
      );

    if (!server) {
      throw new AppError(
        "Project server not found.",
        404
      );
    }

    if (
      !server.createdBy ||
      server.createdBy.toString() !==
        currentUser._id.toString()
    ) {
      throw new AppError(
        "You do not have access to this server.",
        403
      );
    }

    if (
      project.deploymentType !==
      PROJECT_RUNTIME_DEPLOYMENT_TYPES.PM2
    ) {
      throw new AppError(
        "Project runtime management is only available for PM2 deployments.",
        400
      );
    }

    return {
      project,
      server,
    };
  }

  /* -------------------------------------------------------
   * CHECK LISTENING PORT
   * ----------------------------------------------------- */

  async checkPortListening(
    server,
    port
  ) {
    const normalizedPort =
      Number.parseInt(port, 10);

    if (
      !Number.isInteger(normalizedPort) ||
      normalizedPort < 1 ||
      normalizedPort > 65535
    ) {
      return false;
    }

    const portArgument =
      this.escapeShellArgument(
        String(normalizedPort)
      );

    const timeoutSeconds = Math.max(
      1,
      Math.ceil(
        projectRuntimeConfig.pm2
          .portCheckTimeoutMs / 1000
      )
    );

    const command = [
      "timeout",
      `${timeoutSeconds}s`,
      "sh",
      "-lc",
      this.escapeShellArgument(
        `ss -ltnH | awk '{print $4}' | grep -Eq '(^|:)${normalizedPort}$'`
      ),
    ].join(" ");

    try {
      const result =
        await sshManager.execute(
          server,
          command
        );

      return result?.success === true;
    } catch {
      return false;
    }
  }

  /* -------------------------------------------------------
   * MAP RUNTIME TO PROJECT STATUS
   * ----------------------------------------------------- */

  mapRuntimeToProjectStatus(
    runtimeStatus
  ) {
    switch (runtimeStatus) {
      case PROJECT_RUNTIME_STATUS.ONLINE:
        return PROJECT_RUNTIME_PROJECT_STATUS.ONLINE;

      case PROJECT_RUNTIME_STATUS.STOPPED:
      case PROJECT_RUNTIME_STATUS.STOPPING:
        return PROJECT_RUNTIME_PROJECT_STATUS.STOPPED;

      case PROJECT_RUNTIME_STATUS.ERRORED:
        return PROJECT_RUNTIME_PROJECT_STATUS.ERRORED;

      case PROJECT_RUNTIME_STATUS.NOT_FOUND:
      case PROJECT_RUNTIME_STATUS.UNKNOWN:
      case PROJECT_RUNTIME_STATUS.LAUNCHING:
      default:
        return PROJECT_RUNTIME_PROJECT_STATUS.OFFLINE;
    }
  }

  /* -------------------------------------------------------
   * RECONCILE PROJECT STATUS
   * ----------------------------------------------------- */

  async reconcileProjectStatus(
    project,
    runtimeStatus
  ) {
    const expectedStatus =
      this.mapRuntimeToProjectStatus(
        runtimeStatus
      );

    if (
      project.status === expectedStatus
    ) {
      return project.status;
    }

    await projectRepository.updateStatus(
      project._id,
      expectedStatus
    );

    project.status = expectedStatus;

    return expectedStatus;
  }

  /* -------------------------------------------------------
   * BUILD RUNTIME SNAPSHOT
   * ----------------------------------------------------- */

  async buildRuntimeSnapshot(
    project,
    server
  ) {
    const process =
      await pm2Manager.findProcess(
        server,
        project.pm2Name
      );

    const runtime = process
      ? parseProjectRuntimeProcess(process)
      : createMissingProjectRuntime(
          project.pm2Name
        );

    const portListening =
      await this.checkPortListening(
        server,
        project.port
      );

    const projectStatus =
      await this.reconcileProjectStatus(
        project,
        runtime.status
      );

    return {
      ...runtime,

      port: project.port,

      portListening,

      projectStatus,
    };
  }

  /* -------------------------------------------------------
   * GET RUNTIME
   * ----------------------------------------------------- */

  async getRuntime(
    projectId,
    currentUser
  ) {
    const {
      project,
      server,
    } = await this.getRuntimeContext(
      projectId,
      currentUser
    );

    return this.buildRuntimeSnapshot(
      project,
      server
    );
  }

  /* -------------------------------------------------------
   * START RUNTIME
   * ----------------------------------------------------- */

  async start(
    projectId,
    currentUser
  ) {
    const {
      project,
      server,
    } = await this.getRuntimeContext(
      projectId,
      currentUser
    );

    const existingProcess =
      await pm2Manager.findProcess(
        server,
        project.pm2Name
      );

    if (existingProcess) {
      const runtime =
        parseProjectRuntimeProcess(
          existingProcess
        );

      if (
        runtime?.status ===
        PROJECT_RUNTIME_STATUS.ONLINE
      ) {
        throw new AppError(
          "Project process is already online.",
          409
        );
      }

      await pm2Manager.restart(
        server,
        project.pm2Name
      );
    } else {
      await pm2Manager.start(
        server,
        {
          processName:
            project.pm2Name,

          startCommand:
            project.startCommand,

          workingDirectory:
            project.workingDirectory,
        }
      );
    }

    return this.buildRuntimeSnapshot(
      project,
      server
    );
  }

  /* -------------------------------------------------------
   * STOP RUNTIME
   * ----------------------------------------------------- */

  async stop(
    projectId,
    currentUser
  ) {
    const {
      project,
      server,
    } = await this.getRuntimeContext(
      projectId,
      currentUser
    );

    const process =
      await pm2Manager.findProcess(
        server,
        project.pm2Name
      );

    if (!process) {
      throw new AppError(
        "Project PM2 process was not found.",
        404
      );
    }

    const runtime =
      parseProjectRuntimeProcess(process);

    if (
      runtime?.status ===
      PROJECT_RUNTIME_STATUS.STOPPED
    ) {
      throw new AppError(
        "Project process is already stopped.",
        409
      );
    }

    await pm2Manager.stop(
      server,
      project.pm2Name
    );

    return this.buildRuntimeSnapshot(
      project,
      server
    );
  }

  /* -------------------------------------------------------
   * RESTART RUNTIME
   * ----------------------------------------------------- */

  async restart(
    projectId,
    currentUser
  ) {
    const {
      project,
      server,
    } = await this.getRuntimeContext(
      projectId,
      currentUser
    );

    const process =
      await pm2Manager.findProcess(
        server,
        project.pm2Name
      );

    if (!process) {
      throw new AppError(
        "Project PM2 process was not found.",
        404
      );
    }

    await pm2Manager.restart(
      server,
      project.pm2Name
    );

    return this.buildRuntimeSnapshot(
      project,
      server
    );
  }

  /* -------------------------------------------------------
   * RELOAD RUNTIME
   * ----------------------------------------------------- */

  async reload(
    projectId,
    currentUser
  ) {
    const {
      project,
      server,
    } = await this.getRuntimeContext(
      projectId,
      currentUser
    );

    const process =
      await pm2Manager.findProcess(
        server,
        project.pm2Name
      );

    if (!process) {
      throw new AppError(
        "Project PM2 process was not found.",
        404
      );
    }

    await pm2Manager.reload(
      server,
      project.pm2Name
    );

    return this.buildRuntimeSnapshot(
      project,
      server
    );
  }

  /* -------------------------------------------------------
   * GET RUNTIME LOGS
   * ----------------------------------------------------- */

  async getLogs(
    projectId,
    query,
    currentUser
  ) {
    const {
      project,
      server,
    } = await this.getRuntimeContext(
      projectId,
      currentUser
    );

    const process =
      await pm2Manager.findProcess(
        server,
        project.pm2Name
      );

    if (!process) {
      throw new AppError(
        "Project PM2 process was not found.",
        404
      );
    }

    const lines =
      Number.parseInt(query?.lines, 10) ||
      projectRuntimeConfig.pm2
        .defaultLogLines;

    const type =
      query?.type ||
      PROJECT_RUNTIME_LOG_TYPES.ALL;

    const result =
      await pm2Manager.readLogs(
        server,
        {
          processName:
            project.pm2Name,

          lines,

          type,
        }
      );

    return {
      processManager: "pm2",

      processName:
        project.pm2Name,

      type,

      lines,

      stdout:
        result.stdout || "",

      stderr:
        result.stderr || "",
    };
  }

  /* -------------------------------------------------------
   * EXECUTE RUNTIME ACTION
   * ----------------------------------------------------- */

  async executeAction(
    projectId,
    action,
    currentUser
  ) {
    switch (action) {
      case PROJECT_RUNTIME_ACTIONS.START:
        return this.start(
          projectId,
          currentUser
        );

      case PROJECT_RUNTIME_ACTIONS.STOP:
        return this.stop(
          projectId,
          currentUser
        );

      case PROJECT_RUNTIME_ACTIONS.RESTART:
        return this.restart(
          projectId,
          currentUser
        );

      case PROJECT_RUNTIME_ACTIONS.RELOAD:
        return this.reload(
          projectId,
          currentUser
        );

      default:
        throw new AppError(
          "Unsupported project runtime action.",
          400
        );
    }
  }
}

export default new ProjectRuntimeService();