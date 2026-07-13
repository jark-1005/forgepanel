import {
  PROJECT_HEALTH_HISTORY,
  PROJECT_HEALTH_MONITOR_DEFAULTS,
} from "../constants/project-health-monitor.constants.js";

const parsePositiveInteger = (
  value,
  fallback
) => {
  const parsedValue =
    Number.parseInt(
      value,
      10
    );

  if (
    !Number.isInteger(parsedValue) ||
    parsedValue <= 0
  ) {
    return fallback;
  }

  return parsedValue;
};

const projectHealthMonitorConfig =
  Object.freeze({
    intervalMs:
      parsePositiveInteger(
        process.env
          .PROJECT_HEALTH_MONITOR_INTERVAL_MS,
        PROJECT_HEALTH_MONITOR_DEFAULTS
          .INTERVAL_MS
      ),

    retentionDays:
      parsePositiveInteger(
        process.env
          .PROJECT_HEALTH_RETENTION_DAYS,
        PROJECT_HEALTH_MONITOR_DEFAULTS
          .RETENTION_DAYS
      ),

    historyDefaultLimit:
      PROJECT_HEALTH_HISTORY
        .DEFAULT_LIMIT,

    historyMaxLimit:
      PROJECT_HEALTH_HISTORY
        .MAX_LIMIT,
  });

export default projectHealthMonitorConfig;