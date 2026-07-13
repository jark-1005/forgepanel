export const PROJECT_RUNTIME_LOG_TYPES = Object.freeze({
  ALL: "all",
  OUT: "out",
  ERROR: "error",
});

export const PROJECT_RUNTIME_LOG_FAILURE_CODES = Object.freeze({
  UNSUPPORTED_DEPLOYMENT_TYPE: "unsupported_deployment_type",
  PROCESS_NOT_FOUND: "process_not_found",
  PM2_METADATA_FAILED: "pm2_metadata_failed",
  LOG_PATH_NOT_FOUND: "log_path_not_found",
  LOG_READ_FAILED: "log_read_failed",
});

export const PROJECT_RUNTIME_LOG_MESSAGES = Object.freeze({
  UNSUPPORTED_DEPLOYMENT_TYPE:
    "Project runtime logs are only available for PM2 deployments.",

  PROCESS_NOT_FOUND:
    "The configured PM2 process could not be found.",

  PM2_METADATA_FAILED:
    "Unable to resolve PM2 process metadata.",

  LOG_PATH_NOT_FOUND:
    "PM2 log path could not be resolved.",

  LOG_READ_FAILED:
    "Unable to read project runtime logs.",
});