export const PROJECT_HEALTH_STATUSES =
  Object.freeze({
    HEALTHY: "healthy",
    DEGRADED: "degraded",
    PROCESS_DOWN: "process_down",
    PORT_CLOSED: "port_closed",
    HEALTH_CHECK_FAILED:
      "health_check_failed",
  });

export const PROJECT_HEALTH_TRANSITIONS =
  Object.freeze({
    NORMAL: "normal",
    DEGRADATION_DETECTED:
      "degradation_detected",
    OUTAGE_STARTED:
      "outage_started",
    FAILURE_STREAK_CONTINUES:
      "failure_streak_continues",
    RECOVERY_DETECTED:
      "recovery_detected",
  });

export const PROJECT_HEALTH_FAILED_STATUSES =
  Object.freeze([
    PROJECT_HEALTH_STATUSES
      .PROCESS_DOWN,

    PROJECT_HEALTH_STATUSES
      .PORT_CLOSED,

    PROJECT_HEALTH_STATUSES
      .HEALTH_CHECK_FAILED,
  ]);

export const PROJECT_HEALTH_HISTORY =
  Object.freeze({
    DEFAULT_LIMIT: 100,
    MAX_LIMIT: 500,
  });

export const PROJECT_HEALTH_MONITOR_DEFAULTS =
  Object.freeze({
    INTERVAL_MS: 60_000,
    RETENTION_DAYS: 30,
  });