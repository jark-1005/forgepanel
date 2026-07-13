import projectRuntimeService from "./project-runtime.service.js";

import sshManager from "../../../integrations/ssh/ssh.manager.js";

import PROJECT_RUNTIME_LOG_CONFIG from "../config/project-runtime-log.config.js";

import {
  PROJECT_RUNTIME_LOG_TYPES,
  PROJECT_RUNTIME_LOG_FAILURE_CODES,
  PROJECT_RUNTIME_LOG_MESSAGES,
} from "../constants/project-runtime-log.constants.js";

import {
  parseRuntimeLogOutput,
  sortRuntimeLogRecords,
} from "../parsers/project-runtime-log.parser.js";

const createRuntimeLogError = (
  message,
  failureCode,
  statusCode = 400
) => {
  const error = new Error(message);

  error.failureCode = failureCode;
  error.statusCode = statusCode;

  return error;
};

const shellEscape = (value) => {
  return `'${String(value).replace(
    /'/g,
    `'\\''`
  )}'`;
};

const normalizeCommandOutput = (result) => {
  if (typeof result === "string") {
    return result;
  }

  if (
    typeof result?.stdout === "string"
  ) {
    return result.stdout;
  }

  return "";
};

const resolvePm2Process = (
  processes,
  processName
) => {
  if (!Array.isArray(processes)) {
    return null;
  }

  return processes.find((process) => {
    return (
      process?.name === processName ||
      process?.pm2_env?.name === processName
    );
  });
};

const executeRemoteCommand = async (
  server,
  command
) => {
  const result =
    await sshManager.execute(
      server,
      command
    );

  return normalizeCommandOutput(result);
};

const readRemoteLogFile = async (
  server,
  logPath,
  tailLines
) => {
  if (!logPath) {
    return "";
  }

  const safePath = shellEscape(logPath);

  const command = [
    `if [ -f ${safePath} ]; then`,
    `tail -n ${tailLines} -- ${safePath};`,
    "fi",
  ].join(" ");

  return executeRemoteCommand(
    server,
    command
  );
};

const normalizeLimit = (limit) => {
  const parsedLimit = Number.parseInt(
    limit,
    10
  );

  if (Number.isNaN(parsedLimit)) {
    return PROJECT_RUNTIME_LOG_CONFIG.DEFAULT_LIMIT;
  }

  return Math.min(
    Math.max(
      parsedLimit,
      PROJECT_RUNTIME_LOG_CONFIG.MIN_LIMIT
    ),
    PROJECT_RUNTIME_LOG_CONFIG.MAX_LIMIT
  );
};

const normalizeType = (type) => {
  const normalizedType = String(
    type ||
      PROJECT_RUNTIME_LOG_CONFIG.DEFAULT_TYPE
  ).toLowerCase();

  if (
    Object.values(
      PROJECT_RUNTIME_LOG_TYPES
    ).includes(normalizedType)
  ) {
    return normalizedType;
  }

  return PROJECT_RUNTIME_LOG_CONFIG.DEFAULT_TYPE;
};

const normalizeSearch = (search) => {
  return String(search || "")
    .trim()
    .slice(
      0,
      PROJECT_RUNTIME_LOG_CONFIG.MAX_SEARCH_LENGTH
    );
};

const getRuntimeLogs = async (
  projectId,
  currentUser,
  options = {}
) => {
  const {
    project,
    server,
  } =
    await projectRuntimeService.getRuntimeContext(
      projectId,
      currentUser
    );

  if (
    project.deploymentType !== "pm2"
  ) {
    throw createRuntimeLogError(
      PROJECT_RUNTIME_LOG_MESSAGES.UNSUPPORTED_DEPLOYMENT_TYPE,
      PROJECT_RUNTIME_LOG_FAILURE_CODES.UNSUPPORTED_DEPLOYMENT_TYPE,
      400
    );
  }

  const processName = project.pm2Name;

  let pm2Processes;

  try {
    const output =
      await executeRemoteCommand(
        server,
        "pm2 jlist"
      );

    pm2Processes = JSON.parse(
      output.trim()
    );
  } catch (error) {
    throw createRuntimeLogError(
      PROJECT_RUNTIME_LOG_MESSAGES.PM2_METADATA_FAILED,
      PROJECT_RUNTIME_LOG_FAILURE_CODES.PM2_METADATA_FAILED,
      502
    );
  }

  const pm2Process = resolvePm2Process(
    pm2Processes,
    processName
  );

  if (!pm2Process) {
    throw createRuntimeLogError(
      PROJECT_RUNTIME_LOG_MESSAGES.PROCESS_NOT_FOUND,
      PROJECT_RUNTIME_LOG_FAILURE_CODES.PROCESS_NOT_FOUND,
      404
    );
  }

  const outLogPath =
    pm2Process?.pm2_env
      ?.pm_out_log_path;

  const errorLogPath =
    pm2Process?.pm2_env
      ?.pm_err_log_path;

  if (
    !outLogPath &&
    !errorLogPath
  ) {
    throw createRuntimeLogError(
      PROJECT_RUNTIME_LOG_MESSAGES.LOG_PATH_NOT_FOUND,
      PROJECT_RUNTIME_LOG_FAILURE_CODES.LOG_PATH_NOT_FOUND,
      404
    );
  }

  const type = normalizeType(
    options.type
  );

  const limit = normalizeLimit(
    options.limit
  );

  const search = normalizeSearch(
    options.search
  );

  let outRecords = [];
  let errorRecords = [];

  try {
    if (
      type ===
        PROJECT_RUNTIME_LOG_TYPES.ALL ||
      type ===
        PROJECT_RUNTIME_LOG_TYPES.OUT
    ) {
      const outOutput =
        await readRemoteLogFile(
          server,
          outLogPath,
          PROJECT_RUNTIME_LOG_CONFIG.TAIL_LINES
        );

      outRecords =
        parseRuntimeLogOutput(
          outOutput,
          PROJECT_RUNTIME_LOG_TYPES.OUT
        );
    }

    if (
      type ===
        PROJECT_RUNTIME_LOG_TYPES.ALL ||
      type ===
        PROJECT_RUNTIME_LOG_TYPES.ERROR
    ) {
      const errorOutput =
        await readRemoteLogFile(
          server,
          errorLogPath,
          PROJECT_RUNTIME_LOG_CONFIG.TAIL_LINES
        );

      errorRecords =
        parseRuntimeLogOutput(
          errorOutput,
          PROJECT_RUNTIME_LOG_TYPES.ERROR
        );
    }
  } catch (error) {
    throw createRuntimeLogError(
      PROJECT_RUNTIME_LOG_MESSAGES.LOG_READ_FAILED,
      PROJECT_RUNTIME_LOG_FAILURE_CODES.LOG_READ_FAILED,
      502
    );
  }

  let records = [
    ...outRecords,
    ...errorRecords,
  ];

  if (search) {
    const normalizedSearch =
      search.toLowerCase();

    records = records.filter(
      (record) => {
        return record.message
          .toLowerCase()
          .includes(
            normalizedSearch
          );
      }
    );
  }

  records =
    sortRuntimeLogRecords(records);

  records = records.slice(
    0,
    limit
  );

  return {
    records,
  };
};

export default {
  getRuntimeLogs,
};