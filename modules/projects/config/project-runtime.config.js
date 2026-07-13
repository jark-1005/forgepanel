import {
  PROJECT_RUNTIME_LIMITS,
  PROJECT_RUNTIME_LOG_TYPES,
  PROJECT_PROCESS_MANAGERS,
} from "../constants/project-runtime.constants.js";

/* -------------------------------------------------------
 * ENVIRONMENT HELPERS
 * ----------------------------------------------------- */

const parsePositiveInteger = (
  value,
  fallback
) => {
  const parsed = Number.parseInt(value, 10);

  if (
    !Number.isInteger(parsed) ||
    parsed <= 0
  ) {
    return fallback;
  }

  return parsed;
};

/* -------------------------------------------------------
 * PM2 CONFIGURATION
 * ----------------------------------------------------- */

const pm2Config = Object.freeze({
  processManager:
    PROJECT_PROCESS_MANAGERS.PM2,

  binary:
    process.env.PM2_BINARY?.trim() ||
    "pm2",

  commandTimeoutMs: parsePositiveInteger(
    process.env.PROJECT_RUNTIME_COMMAND_TIMEOUT_MS,
    PROJECT_RUNTIME_LIMITS.COMMAND_TIMEOUT_MS
  ),

  portCheckTimeoutMs: parsePositiveInteger(
    process.env.PROJECT_RUNTIME_PORT_CHECK_TIMEOUT_MS,
    PROJECT_RUNTIME_LIMITS.PORT_CHECK_TIMEOUT_MS
  ),

  defaultLogLines: parsePositiveInteger(
    process.env.PROJECT_RUNTIME_DEFAULT_LOG_LINES,
    PROJECT_RUNTIME_LIMITS.DEFAULT_LOG_LINES
  ),

  maxLogLines: parsePositiveInteger(
    process.env.PROJECT_RUNTIME_MAX_LOG_LINES,
    PROJECT_RUNTIME_LIMITS.MAX_LOG_LINES
  ),

  defaultLogType:
    PROJECT_RUNTIME_LOG_TYPES.ALL,
});

/* -------------------------------------------------------
 * NORMALIZED RUNTIME CONFIGURATION
 * ----------------------------------------------------- */

const projectRuntimeConfig = Object.freeze({
  pm2: pm2Config,
});

export default projectRuntimeConfig;