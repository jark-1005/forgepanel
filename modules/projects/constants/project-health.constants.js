const PROJECT_HEALTH_STATUS = Object.freeze({
  HEALTHY: "healthy",
  DEGRADED: "degraded",
  PROCESS_DOWN: "process_down",
  PORT_CLOSED: "port_closed",
  HEALTH_CHECK_FAILED: "health_check_failed",
});

const PROJECT_HEALTH_DIAGNOSIS = Object.freeze({
  HEALTHY: "Application is healthy.",
  DEGRADED: "Application is responding slowly.",
  PROCESS_DOWN: "Application process is not running.",
  PORT_CLOSED: "Application process is running, but the configured port is not listening.",
  HEALTH_CHECK_FAILED: "Application health check failed.",
});

const PROJECT_HEALTH_FAILURE_CODE = Object.freeze({
  PROCESS_DOWN: "PROCESS_DOWN",
  PORT_CLOSED: "PORT_CLOSED",
  HTTP_ERROR: "HTTP_ERROR",
  REQUEST_TIMEOUT: "REQUEST_TIMEOUT",
  CONNECTION_REFUSED: "CONNECTION_REFUSED",
  INVALID_HEALTH_URL: "INVALID_HEALTH_URL",
  REQUEST_FAILED: "REQUEST_FAILED",
});

export {
  PROJECT_HEALTH_STATUS,
  PROJECT_HEALTH_DIAGNOSIS,
  PROJECT_HEALTH_FAILURE_CODE,
};