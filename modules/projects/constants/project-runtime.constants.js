/* -------------------------------------------------------
 * PROJECT RUNTIME STATES
 * ----------------------------------------------------- */

export const PROJECT_RUNTIME_STATUS = Object.freeze({
  ONLINE: "online",
  STOPPED: "stopped",
  STOPPING: "stopping",
  LAUNCHING: "launching",
  ERRORED: "errored",
  UNKNOWN: "unknown",
  NOT_FOUND: "not_found",
});

/* -------------------------------------------------------
 * SUPPORTED PROCESS MANAGERS
 * ----------------------------------------------------- */

export const PROJECT_PROCESS_MANAGERS = Object.freeze({
  PM2: "pm2",
});

/* -------------------------------------------------------
 * SUPPORTED RUNTIME ACTIONS
 * ----------------------------------------------------- */

export const PROJECT_RUNTIME_ACTIONS = Object.freeze({
  START: "start",
  STOP: "stop",
  RESTART: "restart",
  RELOAD: "reload",
});

/* -------------------------------------------------------
 * PM2 RAW PROCESS STATES
 * ----------------------------------------------------- */

export const PM2_PROCESS_STATUS = Object.freeze({
  ONLINE: "online",
  STOPPED: "stopped",
  STOPPING: "stopping",
  LAUNCHING: "launching",
  ERRORED: "errored",
  ONE_LAUNCH_STATUS: "one-launch-status",
});

/* -------------------------------------------------------
 * RUNTIME LOG TYPES
 * ----------------------------------------------------- */

export const PROJECT_RUNTIME_LOG_TYPES = Object.freeze({
  ALL: "all",
  OUT: "out",
  ERROR: "error",
});

/* -------------------------------------------------------
 * RUNTIME LIMITS
 * ----------------------------------------------------- */

export const PROJECT_RUNTIME_LIMITS = Object.freeze({
  DEFAULT_LOG_LINES: 100,
  MIN_LOG_LINES: 1,
  MAX_LOG_LINES: 1000,
  COMMAND_TIMEOUT_MS: 15000,
  PORT_CHECK_TIMEOUT_MS: 5000,
});

/* -------------------------------------------------------
 * PROJECT DEPLOYMENT TYPES
 * ----------------------------------------------------- */

export const PROJECT_RUNTIME_DEPLOYMENT_TYPES = Object.freeze({
  PM2: "pm2",
});

/* -------------------------------------------------------
 * PROJECT STATUS RECONCILIATION
 * ----------------------------------------------------- */

export const PROJECT_RUNTIME_PROJECT_STATUS = Object.freeze({
  ONLINE: "running",
  STOPPED: "stopped",
  ERRORED: "errored",
  OFFLINE: "offline",
});

/* -------------------------------------------------------
 * PM2 PROCESS FIELD NAMES
 * ----------------------------------------------------- */

export const PM2_PROCESS_FIELDS = Object.freeze({
  ENV: "pm2_env",
  MONITORING: "monit",
  PID: "pid",
  NAME: "name",
});

/* -------------------------------------------------------
 * RUNTIME ERROR CODES
 * ----------------------------------------------------- */

export const PROJECT_RUNTIME_ERROR_CODES = Object.freeze({
  UNSUPPORTED_DEPLOYMENT_TYPE:
    "PROJECT_RUNTIME_UNSUPPORTED_DEPLOYMENT_TYPE",

  PROCESS_NOT_FOUND:
    "PROJECT_RUNTIME_PROCESS_NOT_FOUND",

  PROCESS_COMMAND_FAILED:
    "PROJECT_RUNTIME_PROCESS_COMMAND_FAILED",

  PROCESS_DISCOVERY_FAILED:
    "PROJECT_RUNTIME_PROCESS_DISCOVERY_FAILED",

  LOG_READ_FAILED:
    "PROJECT_RUNTIME_LOG_READ_FAILED",

  PORT_CHECK_FAILED:
    "PROJECT_RUNTIME_PORT_CHECK_FAILED",
});