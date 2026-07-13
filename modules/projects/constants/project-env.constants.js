export const PROJECT_ENV_RECORD_TYPES = {
  VARIABLE: "variable",
};

export const PROJECT_ENV_MUTATION_ACTIONS = {
  CREATED: "created",
  UPDATED: "updated",
  DELETED: "deleted",
};

export const PROJECT_ENV_RUNTIME_ACTIONS = {
  NONE: "none",
  RELOAD: "reload",
  RESTART: "restart",
};

export const PROJECT_ENV_RUNTIME_STATUSES = {
  NOT_REQUESTED: "not_requested",
  APPLIED: "applied",
  FAILED: "failed",
};

export const PROJECT_ENV_WRITE_STRATEGIES = {
  ATOMIC_REPLACE: "atomic_replace",
};

export const PROJECT_ENV_FAILURE_CODES = {
  ENV_NOT_FOUND:
    "PROJECT_ENV_NOT_FOUND",

  ENV_NOT_A_FILE:
    "PROJECT_ENV_NOT_A_FILE",

  ENV_PATH_ESCAPE_DETECTED:
    "PROJECT_ENV_PATH_ESCAPE_DETECTED",

  ENV_TOO_LARGE:
    "PROJECT_ENV_TOO_LARGE",

  ENV_READ_FAILED:
    "PROJECT_ENV_READ_FAILED",

  ENV_PARSE_FAILED:
    "PROJECT_ENV_PARSE_FAILED",

  ENV_VARIABLE_LIMIT_EXCEEDED:
    "PROJECT_ENV_VARIABLE_LIMIT_EXCEEDED",

  ENV_DUPLICATE_KEY:
    "PROJECT_ENV_DUPLICATE_KEY",

  ENV_WRITE_FAILED:
    "PROJECT_ENV_WRITE_FAILED",

  ENV_RESULT_TOO_LARGE:
    "PROJECT_ENV_RESULT_TOO_LARGE",

  ENV_MUTATION_FAILED:
    "PROJECT_ENV_MUTATION_FAILED",

  ENV_VARIABLE_NOT_FOUND:
    "PROJECT_ENV_VARIABLE_NOT_FOUND",

  ENV_DELETE_FAILED:
    "PROJECT_ENV_DELETE_FAILED",

  ENV_TEMP_FILE_CREATE_FAILED:
    "PROJECT_ENV_TEMP_FILE_CREATE_FAILED",

  ENV_TEMP_FILE_WRITE_FAILED:
    "PROJECT_ENV_TEMP_FILE_WRITE_FAILED",

  ENV_TEMP_FILE_PERMISSION_FAILED:
    "PROJECT_ENV_TEMP_FILE_PERMISSION_FAILED",

  ENV_ATOMIC_REPLACE_FAILED:
    "PROJECT_ENV_ATOMIC_REPLACE_FAILED",

  ENV_TEMP_FILE_CLEANUP_FAILED:
    "PROJECT_ENV_TEMP_FILE_CLEANUP_FAILED",

  ENV_RUNTIME_ACTION_INVALID:
    "PROJECT_ENV_RUNTIME_ACTION_INVALID",

  ENV_RUNTIME_APPLY_FAILED:
    "PROJECT_ENV_RUNTIME_APPLY_FAILED",

  ENV_RUNTIME_VERIFICATION_FAILED:
    "PROJECT_ENV_RUNTIME_VERIFICATION_FAILED",
};

export const PROJECT_ENV_MESSAGES = {
  ENV_NOT_FOUND:
    "Project environment file was not found.",

  ENV_NOT_A_FILE:
    "Project environment path is not a regular file.",

  ENV_PATH_ESCAPE_DETECTED:
    "Project environment path escapes the deployment root.",

  ENV_TOO_LARGE:
    "Project environment file exceeds the allowed size.",

  ENV_READ_FAILED:
    "Project environment file could not be read.",

  ENV_PARSE_FAILED:
    "Project environment file could not be parsed.",

  ENV_VARIABLE_LIMIT_EXCEEDED:
    "Project environment variable limit was exceeded.",

  ENV_DUPLICATE_KEY:
    "Project environment contains a duplicate variable key.",

  ENV_WRITE_FAILED:
    "Project environment file could not be written.",

  ENV_RESULT_TOO_LARGE:
    "Updated project environment file exceeds the allowed size.",

  ENV_MUTATION_FAILED:
    "Project environment variable could not be updated.",

  ENV_VARIABLE_NOT_FOUND:
    "Project environment variable was not found.",

  ENV_DELETE_FAILED:
    "Project environment variable could not be deleted.",

  ENV_TEMP_FILE_CREATE_FAILED:
    "Project environment temporary file could not be created.",

  ENV_TEMP_FILE_WRITE_FAILED:
    "Project environment temporary file could not be written.",

  ENV_TEMP_FILE_PERMISSION_FAILED:
    "Project environment temporary file permissions could not be secured.",

  ENV_ATOMIC_REPLACE_FAILED:
    "Project environment file could not be atomically replaced.",

  ENV_TEMP_FILE_CLEANUP_FAILED:
    "Project environment temporary file could not be cleaned up.",

  ENV_RUNTIME_ACTION_INVALID:
    "Project environment runtime action is invalid.",

  ENV_RUNTIME_APPLY_FAILED:
    "Project environment changes could not be applied to the runtime.",

  ENV_RUNTIME_VERIFICATION_FAILED:
    "Project runtime could not be verified after applying environment changes.",

  ENV_VARIABLE_CREATED:
    "Project environment variable created successfully.",

  ENV_VARIABLE_UPDATED:
    "Project environment variable updated successfully.",

  ENV_VARIABLE_DELETED:
    "Project environment variable deleted successfully.",

  ENV_VARIABLE_CREATED_AND_APPLIED:
    "Project environment variable created and applied to the runtime successfully.",

  ENV_VARIABLE_UPDATED_AND_APPLIED:
    "Project environment variable updated and applied to the runtime successfully.",

  ENV_VARIABLE_DELETED_AND_APPLIED:
    "Project environment variable deleted and applied to the runtime successfully.",
};

export const PROJECT_ENV_STATUS_CODES = {
  ENV_NOT_FOUND: 404,

  ENV_NOT_A_FILE: 400,

  ENV_PATH_ESCAPE_DETECTED: 403,

  ENV_TOO_LARGE: 413,

  ENV_READ_FAILED: 500,

  ENV_PARSE_FAILED: 422,

  ENV_VARIABLE_LIMIT_EXCEEDED: 422,

  ENV_DUPLICATE_KEY: 409,

  ENV_WRITE_FAILED: 500,

  ENV_RESULT_TOO_LARGE: 413,

  ENV_MUTATION_FAILED: 422,

  ENV_VARIABLE_NOT_FOUND: 404,

  ENV_DELETE_FAILED: 422,

  ENV_TEMP_FILE_CREATE_FAILED: 500,

  ENV_TEMP_FILE_WRITE_FAILED: 500,

  ENV_TEMP_FILE_PERMISSION_FAILED: 500,

  ENV_ATOMIC_REPLACE_FAILED: 500,

  ENV_TEMP_FILE_CLEANUP_FAILED: 500,

  ENV_RUNTIME_ACTION_INVALID: 400,

  ENV_RUNTIME_APPLY_FAILED: 500,

  ENV_RUNTIME_VERIFICATION_FAILED: 502,
};