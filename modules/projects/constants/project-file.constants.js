export const PROJECT_FILE_TYPES = Object.freeze({
  FILE: "file",
  DIRECTORY: "directory",
  SYMLINK: "symlink",
  UNKNOWN: "unknown",
});

export const PROJECT_FILE_FAILURE_CODES = Object.freeze({
  INVALID_FILE_PATH: "invalid_file_path",
  PATH_ESCAPE_DETECTED: "path_escape_detected",

  FILE_NOT_FOUND: "file_not_found",
  DIRECTORY_NOT_FOUND: "directory_not_found",

  NOT_A_FILE: "not_a_file",
  NOT_A_DIRECTORY: "not_a_directory",

  FILE_TOO_LARGE: "file_too_large",
  FILE_WRITE_TOO_LARGE: "file_write_too_large",
  UNSUPPORTED_FILE_TYPE: "unsupported_file_type",

  FILE_READ_FAILED: "file_read_failed",
  DIRECTORY_READ_FAILED: "directory_read_failed",

  FILE_ALREADY_EXISTS: "file_already_exists",
  DIRECTORY_ALREADY_EXISTS: "directory_already_exists",

  PARENT_DIRECTORY_NOT_FOUND:
    "parent_directory_not_found",

  PARENT_NOT_A_DIRECTORY:
    "parent_not_a_directory",

  DESTINATION_ALREADY_EXISTS:
    "destination_already_exists",

  DIRECTORY_NOT_EMPTY:
    "directory_not_empty",

  FILE_WRITE_FAILED: "file_write_failed",
  FILE_CREATE_FAILED: "file_create_failed",

  DIRECTORY_CREATE_FAILED:
    "directory_create_failed",

  FILE_MOVE_FAILED: "file_move_failed",
  FILE_DELETE_FAILED: "file_delete_failed",

  ROOT_MUTATION_FORBIDDEN:
    "root_mutation_forbidden",
  MOVE_INTO_SELF_FORBIDDEN: "move_into_self_forbidden",
  SOURCE_NOT_FOUND: "source_not_found",
});

export const PROJECT_FILE_STATUS_CODES = Object.freeze({
  INVALID_FILE_PATH: 400,
  PATH_ESCAPE_DETECTED: 400,

  FILE_NOT_FOUND: 404,
  DIRECTORY_NOT_FOUND: 404,

  NOT_A_FILE: 400,
  NOT_A_DIRECTORY: 400,

  FILE_TOO_LARGE: 413,
  FILE_WRITE_TOO_LARGE: 413,
  UNSUPPORTED_FILE_TYPE: 400,

  FILE_READ_FAILED: 500,
  DIRECTORY_READ_FAILED: 500,

  FILE_ALREADY_EXISTS: 409,
  DIRECTORY_ALREADY_EXISTS: 409,

  PARENT_DIRECTORY_NOT_FOUND: 404,
  PARENT_NOT_A_DIRECTORY: 400,

  DESTINATION_ALREADY_EXISTS: 409,

  DIRECTORY_NOT_EMPTY: 409,

  FILE_WRITE_FAILED: 500,
  FILE_CREATE_FAILED: 500,

  DIRECTORY_CREATE_FAILED: 500,

  FILE_MOVE_FAILED: 500,
  FILE_DELETE_FAILED: 500,

  ROOT_MUTATION_FORBIDDEN: 400,
  MOVE_INTO_SELF_FORBIDDEN: 400,
  SOURCE_NOT_FOUND: 404,
});

export const PROJECT_FILE_MESSAGES = Object.freeze({
  INVALID_FILE_PATH:
    "The requested project file path is invalid.",

  PATH_ESCAPE_DETECTED:
    "The requested path escapes the project deployment root.",

  FILE_NOT_FOUND:
    "The requested project file was not found.",

  DIRECTORY_NOT_FOUND:
    "The requested project directory was not found.",

  NOT_A_FILE:
    "The requested path is not a regular file.",

  NOT_A_DIRECTORY:
    "The requested path is not a directory.",

  FILE_TOO_LARGE:
    "The requested project file exceeds the read size limit.",
  FILE_WRITE_TOO_LARGE: "The requested project file exceeds the write size limit.",

  UNSUPPORTED_FILE_TYPE:
    "The requested project file type is not supported.",

  FILE_READ_FAILED:
    "Failed to read the requested project file.",

  DIRECTORY_READ_FAILED:
    "Failed to read the requested project directory.",

  FILE_ALREADY_EXISTS:
    "A project file already exists at the requested path.",

  DIRECTORY_ALREADY_EXISTS:
    "A project directory already exists at the requested path.",

  PARENT_DIRECTORY_NOT_FOUND:
    "The parent project directory was not found.",

  PARENT_NOT_A_DIRECTORY:
    "The parent project path is not a directory.",

  DESTINATION_ALREADY_EXISTS:
    "The destination project path already exists.",

  DIRECTORY_NOT_EMPTY:
    "The requested project directory is not empty.",

  FILE_WRITE_FAILED:
    "Failed to update the requested project file.",

  FILE_CREATE_FAILED:
    "Failed to create the requested project file.",

  DIRECTORY_CREATE_FAILED:
    "Failed to create the requested project directory.",

  FILE_MOVE_FAILED:
    "Failed to move the requested project file or directory.",

  FILE_DELETE_FAILED:
    "Failed to delete the requested project file or directory.",

  ROOT_MUTATION_FORBIDDEN:
    "The project deployment root cannot be modified by this operation.",

  MOVE_INTO_SELF_FORBIDDEN:
    "The source project directory cannot be moved into itself.",

  SOURCE_NOT_FOUND:
    "The source project path was not found.",
});

export const PROJECT_FILE_REMOTE_TYPES = Object.freeze({
  FILE: "f",
  DIRECTORY: "d",
  SYMLINK: "l",
});

