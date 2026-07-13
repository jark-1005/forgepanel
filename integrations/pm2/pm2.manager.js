import sshManager from "../ssh/ssh.manager.js";

import projectRuntimeConfig from "../../modules/projects/config/project-runtime.config.js";

import {
  PROJECT_RUNTIME_ACTIONS,
  PROJECT_RUNTIME_ERROR_CODES,
  PROJECT_RUNTIME_LOG_TYPES,
} from "../../modules/projects/constants/project-runtime.constants.js";

/* -------------------------------------------------------
 * PM2 MANAGER
 * ----------------------------------------------------- */

class Pm2Manager {
  constructor() {
    this.config = projectRuntimeConfig.pm2;
  }

  /* -------------------------------------------------------
   * CREATE MANAGER ERROR
   * ----------------------------------------------------- */

  createManagerError(
    message,
    code,
    cause = null
  ) {
    const error = new Error(message);

    error.code = code;

    if (cause) {
      error.cause = cause;
    }

    return error;
  }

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
   * NORMALIZE PROCESS NAME
   * ----------------------------------------------------- */

  normalizeProcessName(processName) {
    if (
      typeof processName !== "string" ||
      !processName.trim()
    ) {
      throw this.createManagerError(
        "PM2 process name is required.",
        PROJECT_RUNTIME_ERROR_CODES
          .PROCESS_COMMAND_FAILED
      );
    }

    return processName.trim();
  }

  /* -------------------------------------------------------
   * NORMALIZE WORKING DIRECTORY
   * ----------------------------------------------------- */

  normalizeWorkingDirectory(
    workingDirectory
  ) {
    if (
      typeof workingDirectory !== "string" ||
      !workingDirectory.trim()
    ) {
      throw this.createManagerError(
        "Project working directory is required.",
        PROJECT_RUNTIME_ERROR_CODES
          .PROCESS_COMMAND_FAILED
      );
    }

    return workingDirectory.trim();
  }

  /* -------------------------------------------------------
   * VALIDATE SERVER
   * ----------------------------------------------------- */

  validateServer(server) {
    if (!server?._id) {
      throw this.createManagerError(
        "Target server is required.",
        PROJECT_RUNTIME_ERROR_CODES
          .PROCESS_COMMAND_FAILED
      );
    }
  }

  /* -------------------------------------------------------
   * EXECUTE REMOTE PM2 COMMAND
   * ----------------------------------------------------- */

  async execute(server, args) {
    this.validateServer(server);

    if (!Array.isArray(args)) {
      throw this.createManagerError(
        "PM2 command arguments are invalid.",
        PROJECT_RUNTIME_ERROR_CODES
          .PROCESS_COMMAND_FAILED
      );
    }

    const binary =
      this.escapeShellArgument(
        this.config.binary
      );

    const commandArguments = args
      .map((argument) =>
        this.escapeShellArgument(argument)
      )
      .join(" ");

    const command = [
      "timeout",
      `${Math.ceil(
        this.config.commandTimeoutMs / 1000
      )}s`,
      binary,
      commandArguments,
    ]
      .filter(Boolean)
      .join(" ");

    try {
      const result =
        await sshManager.execute(
          server,
          command
        );

      if (!result?.success) {
        throw this.createManagerError(
          result?.stderr?.trim() ||
            result?.stdout?.trim() ||
            "Remote PM2 command failed.",
          PROJECT_RUNTIME_ERROR_CODES
            .PROCESS_COMMAND_FAILED
        );
      }

      return {
        stdout: result.stdout || "",
        stderr: result.stderr || "",
      };
    } catch (error) {
      if (
        error?.code ===
        PROJECT_RUNTIME_ERROR_CODES
          .PROCESS_COMMAND_FAILED
      ) {
        throw error;
      }

      throw this.createManagerError(
        error?.message ||
          "Unable to execute remote PM2 command.",
        PROJECT_RUNTIME_ERROR_CODES
          .PROCESS_COMMAND_FAILED,
        error
      );
    }
  }

  /* -------------------------------------------------------
   * EXECUTE REMOTE SHELL COMMAND
   * ----------------------------------------------------- */

  async executeShell(
    server,
    command
  ) {
    this.validateServer(server);

    if (
      typeof command !== "string" ||
      !command.trim()
    ) {
      throw this.createManagerError(
        "Remote shell command is required.",
        PROJECT_RUNTIME_ERROR_CODES
          .PROCESS_COMMAND_FAILED
      );
    }

    try {
      const result =
        await sshManager.execute(
          server,
          command
        );

      if (!result?.success) {
        throw this.createManagerError(
          result?.stderr?.trim() ||
            result?.stdout?.trim() ||
            "Remote PM2 environment command failed.",
          PROJECT_RUNTIME_ERROR_CODES
            .PROCESS_COMMAND_FAILED
        );
      }

      return {
        stdout: result.stdout || "",
        stderr: result.stderr || "",
      };
    } catch (error) {
      if (
        error?.code ===
        PROJECT_RUNTIME_ERROR_CODES
          .PROCESS_COMMAND_FAILED
      ) {
        throw error;
      }

      throw this.createManagerError(
        error?.message ||
          "Unable to execute remote PM2 environment command.",
        PROJECT_RUNTIME_ERROR_CODES
          .PROCESS_COMMAND_FAILED,
        error
      );
    }
  }

  /* -------------------------------------------------------
   * BUILD ENVIRONMENT APPLY COMMAND
   * ----------------------------------------------------- */

  buildEnvironmentApplyCommand(
    processName,
    workingDirectory,
    action
  ) {
    const normalizedName =
      this.normalizeProcessName(
        processName
      );

    const normalizedWorkingDirectory =
      this.normalizeWorkingDirectory(
        workingDirectory
      );

    if (
      action !==
        PROJECT_RUNTIME_ACTIONS.RESTART &&
      action !==
        PROJECT_RUNTIME_ACTIONS.RELOAD
    ) {
      throw this.createManagerError(
        "Invalid PM2 environment runtime action.",
        PROJECT_RUNTIME_ERROR_CODES
          .PROCESS_COMMAND_FAILED
      );
    }

    const quotedWorkingDirectory =
      this.escapeShellArgument(
        normalizedWorkingDirectory
      );

    const quotedProcessName =
      this.escapeShellArgument(
        normalizedName
      );

    const quotedPm2Binary =
      this.escapeShellArgument(
        this.config.binary
      );

    const timeoutSeconds =
      Math.ceil(
        this.config.commandTimeoutMs /
          1000
      );

    return [
      `cd ${quotedWorkingDirectory}`,

      'test -f .env',

      "set -a",

      ". ./.env",

      "set +a",

      [
        "timeout",
        `${timeoutSeconds}s`,
        quotedPm2Binary,
        action,
        quotedProcessName,
        "--update-env",
      ].join(" "),
    ].join(" && ");
  }

  /* -------------------------------------------------------
   * LIST PROCESSES
   * ----------------------------------------------------- */

  async listProcesses(server) {
    try {
      const { stdout } =
        await this.execute(server, [
          "jlist",
        ]);

      const output = stdout.trim();

      if (!output) {
        return [];
      }

      const processes = JSON.parse(output);

      if (!Array.isArray(processes)) {
        throw new Error(
          "PM2 jlist did not return an array."
        );
      }

      return processes;
    } catch (error) {
      if (
        error?.code ===
        PROJECT_RUNTIME_ERROR_CODES
          .PROCESS_COMMAND_FAILED
      ) {
        throw error;
      }

      throw this.createManagerError(
        "Unable to discover PM2 processes.",
        PROJECT_RUNTIME_ERROR_CODES
          .PROCESS_DISCOVERY_FAILED,
        error
      );
    }
  }

  /* -------------------------------------------------------
   * FIND PROCESS
   * ----------------------------------------------------- */

  async findProcess(
    server,
    processName
  ) {
    const normalizedName =
      this.normalizeProcessName(processName);

    const processes =
      await this.listProcesses(server);

    return (
      processes.find(
        (process) =>
          process?.name === normalizedName
      ) || null
    );
  }

  /* -------------------------------------------------------
   * START PROCESS
   * ----------------------------------------------------- */

  async start(
    server,
    {
      processName,
      startCommand,
      workingDirectory,
    }
  ) {
    const normalizedName =
      this.normalizeProcessName(processName);

    if (
      typeof startCommand !== "string" ||
      !startCommand.trim()
    ) {
      throw this.createManagerError(
        "Project start command is required.",
        PROJECT_RUNTIME_ERROR_CODES
          .PROCESS_COMMAND_FAILED
      );
    }

    const normalizedWorkingDirectory =
      this.normalizeWorkingDirectory(
        workingDirectory
      );

    return this.execute(server, [
      "start",
      "sh",
      "--name",
      normalizedName,
      "--cwd",
      normalizedWorkingDirectory,
      "--",
      "-lc",
      startCommand.trim(),
    ]);
  }

  /* -------------------------------------------------------
   * STOP PROCESS
   * ----------------------------------------------------- */

  async stop(server, processName) {
    const normalizedName =
      this.normalizeProcessName(processName);

    return this.execute(server, [
      PROJECT_RUNTIME_ACTIONS.STOP,
      normalizedName,
    ]);
  }

  /* -------------------------------------------------------
   * RESTART PROCESS
   * ----------------------------------------------------- */

  async restart(
    server,
    processName
  ) {
    const normalizedName =
      this.normalizeProcessName(processName);

    return this.execute(server, [
      PROJECT_RUNTIME_ACTIONS.RESTART,
      normalizedName,
    ]);
  }

  /* -------------------------------------------------------
   * RELOAD PROCESS
   * ----------------------------------------------------- */

  async reload(
    server,
    processName
  ) {
    const normalizedName =
      this.normalizeProcessName(processName);

    return this.execute(server, [
      PROJECT_RUNTIME_ACTIONS.RELOAD,
      normalizedName,
    ]);
  }

  /* -------------------------------------------------------
   * RESTART PROCESS WITH PROJECT ENVIRONMENT
   * ----------------------------------------------------- */

  async restartWithEnvironment(
    server,
    processName,
    workingDirectory
  ) {
    const command =
      this.buildEnvironmentApplyCommand(
        processName,
        workingDirectory,
        PROJECT_RUNTIME_ACTIONS.RESTART
      );

    return this.executeShell(
      server,
      command
    );
  }

  /* -------------------------------------------------------
   * RELOAD PROCESS WITH PROJECT ENVIRONMENT
   * ----------------------------------------------------- */

  async reloadWithEnvironment(
    server,
    processName,
    workingDirectory
  ) {
    const command =
      this.buildEnvironmentApplyCommand(
        processName,
        workingDirectory,
        PROJECT_RUNTIME_ACTIONS.RELOAD
      );

    return this.executeShell(
      server,
      command
    );
  }

  /* -------------------------------------------------------
   * READ PROCESS LOGS
   * ----------------------------------------------------- */

  async readLogs(
    server,
    {
      processName,
      lines,
      type,
    }
  ) {
    const normalizedName =
      this.normalizeProcessName(processName);

    const normalizedLines =
      Number.parseInt(lines, 10);

    if (
      !Number.isInteger(normalizedLines) ||
      normalizedLines <= 0 ||
      normalizedLines >
        this.config.maxLogLines
    ) {
      throw this.createManagerError(
        "Invalid PM2 log line limit.",
        PROJECT_RUNTIME_ERROR_CODES
          .LOG_READ_FAILED
      );
    }

    if (
      !Object.values(
        PROJECT_RUNTIME_LOG_TYPES
      ).includes(type)
    ) {
      throw this.createManagerError(
        "Invalid PM2 log type.",
        PROJECT_RUNTIME_ERROR_CODES
          .LOG_READ_FAILED
      );
    }

    const args = [
      "logs",
      normalizedName,
      "--nostream",
      "--lines",
      String(normalizedLines),
      "--raw",
    ];

    if (
      type ===
      PROJECT_RUNTIME_LOG_TYPES.ERROR
    ) {
      args.push("--err");
    }

    if (
      type ===
      PROJECT_RUNTIME_LOG_TYPES.OUT
    ) {
      args.push("--out");
    }

    try {
      return await this.execute(
        server,
        args
      );
    } catch (error) {
      throw this.createManagerError(
        error?.message ||
          "Unable to read PM2 logs.",
        PROJECT_RUNTIME_ERROR_CODES
          .LOG_READ_FAILED,
        error
      );
    }
  }
}

export default new Pm2Manager();