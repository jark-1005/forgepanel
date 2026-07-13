import {
  PM2_PROCESS_STATUS,
  PROJECT_PROCESS_MANAGERS,
  PROJECT_RUNTIME_STATUS,
} from "../constants/project-runtime.constants.js";

/* -------------------------------------------------------
 * NUMBER HELPERS
 * ----------------------------------------------------- */

const toFiniteNumber = (
  value,
  fallback = 0
) => {
  const parsed = Number(value);

  return Number.isFinite(parsed)
    ? parsed
    : fallback;
};

const toNonNegativeInteger = (
  value,
  fallback = 0
) => {
  const parsed = Number.parseInt(value, 10);

  return (
    Number.isInteger(parsed) &&
    parsed >= 0
  )
    ? parsed
    : fallback;
};

/* -------------------------------------------------------
 * NORMALIZE PM2 STATUS
 * ----------------------------------------------------- */

const normalizePm2Status = (status) => {
  switch (status) {
    case PM2_PROCESS_STATUS.ONLINE:
      return PROJECT_RUNTIME_STATUS.ONLINE;

    case PM2_PROCESS_STATUS.STOPPED:
      return PROJECT_RUNTIME_STATUS.STOPPED;

    case PM2_PROCESS_STATUS.STOPPING:
      return PROJECT_RUNTIME_STATUS.STOPPING;

    case PM2_PROCESS_STATUS.LAUNCHING:
    case PM2_PROCESS_STATUS.ONE_LAUNCH_STATUS:
      return PROJECT_RUNTIME_STATUS.LAUNCHING;

    case PM2_PROCESS_STATUS.ERRORED:
      return PROJECT_RUNTIME_STATUS.ERRORED;

    default:
      return PROJECT_RUNTIME_STATUS.UNKNOWN;
  }
};

/* -------------------------------------------------------
 * CALCULATE UPTIME
 * ----------------------------------------------------- */

const calculateUptimeSeconds = (
  status,
  pmUptime
) => {
  if (
    status !== PROJECT_RUNTIME_STATUS.ONLINE
  ) {
    return 0;
  }

  const startedAt = Number(pmUptime);

  if (
    !Number.isFinite(startedAt) ||
    startedAt <= 0
  ) {
    return 0;
  }

  const uptimeMilliseconds =
    Date.now() - startedAt;

  if (uptimeMilliseconds <= 0) {
    return 0;
  }

  return Math.floor(
    uptimeMilliseconds / 1000
  );
};

/* -------------------------------------------------------
 * PARSE PM2 PROCESS
 * ----------------------------------------------------- */

export const parseProjectRuntimeProcess = (
  process
) => {
  if (
    !process ||
    typeof process !== "object"
  ) {
    return null;
  }

  const pm2Environment =
    process.pm2_env || {};

  const monitoring =
    process.monit || {};

  const status = normalizePm2Status(
    pm2Environment.status
  );

  return {
    status,

    processManager:
      PROJECT_PROCESS_MANAGERS.PM2,

    processName:
      typeof process.name === "string"
        ? process.name
        : "",

    pid: toNonNegativeInteger(
      process.pid
    ),

    cpuPercent: toFiniteNumber(
      monitoring.cpu
    ),

    memoryBytes: toNonNegativeInteger(
      monitoring.memory
    ),

    uptimeSeconds:
      calculateUptimeSeconds(
        status,
        pm2Environment.pm_uptime
      ),

    restartCount:
      toNonNegativeInteger(
        pm2Environment.restart_time
      ),
  };
};

/* -------------------------------------------------------
 * CREATE MISSING PROCESS RUNTIME
 * ----------------------------------------------------- */

export const createMissingProjectRuntime = (
  processName
) => ({
  status:
    PROJECT_RUNTIME_STATUS.NOT_FOUND,

  processManager:
    PROJECT_PROCESS_MANAGERS.PM2,

  processName:
    typeof processName === "string"
      ? processName
      : "",

  pid: 0,

  cpuPercent: 0,

  memoryBytes: 0,

  uptimeSeconds: 0,

  restartCount: 0,
});

/* -------------------------------------------------------
 * DEFAULT EXPORT
 * ----------------------------------------------------- */

export default {
  parseProjectRuntimeProcess,
  createMissingProjectRuntime,
};