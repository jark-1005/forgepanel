/* -------------------------------------------------------
 * PROJECT DEPLOYMENT ACTIONS
 * ----------------------------------------------------- */

export const PROJECT_DEPLOYMENT_ACTIONS = {
  GIT_INSPECT:
    "git_inspect",

  GIT_UPDATE_CHECK:
    "git_update_check",

  DEPLOYMENT_PREFLIGHT:
    "deployment_preflight",

  SOURCE_UPDATE:
    "source_update",

  DEPENDENCY_INSTALL:
    "dependency_install",

  BUILD_EXECUTE:
    "build_execute",

  PROJECT_DETECTION:
    "project_detection",
};

/* -------------------------------------------------------
 * PROJECT DEPLOYMENT ERROR CODES
 * ----------------------------------------------------- */

export const PROJECT_DEPLOYMENT_ERROR_CODES = {
  GIT_INSPECTION_FAILED:
    "PROJECT_GIT_INSPECTION_FAILED",

  GIT_UPDATE_CHECK_FAILED:
    "PROJECT_GIT_UPDATE_CHECK_FAILED",

  GIT_FETCH_FAILED:
    "PROJECT_GIT_FETCH_FAILED",

  GIT_REPOSITORY_REQUIRED:
    "PROJECT_GIT_REPOSITORY_REQUIRED",

  GIT_UPSTREAM_MISSING:
    "PROJECT_GIT_UPSTREAM_MISSING",

  GIT_LOCAL_COMMIT_MISSING:
    "PROJECT_GIT_LOCAL_COMMIT_MISSING",

  GIT_REMOTE_COMMIT_MISSING:
    "PROJECT_GIT_REMOTE_COMMIT_MISSING",

  GIT_TRACKING_STATUS_FAILED:
    "PROJECT_GIT_TRACKING_STATUS_FAILED",

  DEPLOYMENT_PREFLIGHT_FAILED:
    "PROJECT_DEPLOYMENT_PREFLIGHT_FAILED",

  SOURCE_UPDATE_PREFLIGHT_BLOCKED:
    "PROJECT_SOURCE_UPDATE_PREFLIGHT_BLOCKED",

  SOURCE_UPDATE_FAILED:
    "PROJECT_SOURCE_UPDATE_FAILED",

  SOURCE_UPDATE_VERIFICATION_FAILED:
    "PROJECT_SOURCE_UPDATE_VERIFICATION_FAILED",

  DEPENDENCY_LOCKFILE_MISSING:
    "PROJECT_DEPENDENCY_LOCKFILE_MISSING",

  DEPENDENCY_LOCKFILE_AMBIGUOUS:
    "PROJECT_DEPENDENCY_LOCKFILE_AMBIGUOUS",

  DEPENDENCY_PACKAGE_MANAGER_UNAVAILABLE:
    "PROJECT_DEPENDENCY_PACKAGE_MANAGER_UNAVAILABLE",

  DEPENDENCY_INSTALL_FAILED:
    "PROJECT_DEPENDENCY_INSTALL_FAILED",

  PROJECT_NOT_FOUND:
    "PROJECT_DEPLOYMENT_PROJECT_NOT_FOUND",

  SERVER_NOT_FOUND:
    "PROJECT_DEPLOYMENT_SERVER_NOT_FOUND",

  PROJECT_ACCESS_DENIED:
    "PROJECT_DEPLOYMENT_PROJECT_ACCESS_DENIED",

  SERVER_ACCESS_DENIED:
    "PROJECT_DEPLOYMENT_SERVER_ACCESS_DENIED",

  PROJECT_PATH_MISSING:
    "PROJECT_DEPLOYMENT_PATH_MISSING",

  BUILD_PACKAGE_JSON_MISSING:
    "PROJECT_BUILD_PACKAGE_JSON_MISSING",

  BUILD_PACKAGE_JSON_INVALID:
    "PROJECT_BUILD_PACKAGE_JSON_INVALID",

  BUILD_SCRIPT_MISSING:
    "PROJECT_BUILD_SCRIPT_MISSING",

  BUILD_FAILED:
    "PROJECT_BUILD_FAILED",

  DEPLOYMENT_STRATEGY_NOT_DETECTED:
    "PROJECT_DEPLOYMENT_STRATEGY_NOT_DETECTED",

  DEPLOYMENT_STRATEGY_AMBIGUOUS:
    "PROJECT_DEPLOYMENT_STRATEGY_AMBIGUOUS",

  DEPLOYMENT_STRATEGY_INSPECTION_FAILED:
    "PROJECT_DEPLOYMENT_STRATEGY_INSPECTION_FAILED",
};


/* -------------------------------------------------------
 * DEPLOYMENT STRATEGY EXECUTION ERROR CODES
 * ----------------------------------------------------- */

export const DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES = {
  DEPENDENCY_NOT_DETECTED:
    "DEPLOYMENT_DEPENDENCY_NOT_DETECTED",

  DEPENDENCY_AMBIGUOUS:
    "DEPLOYMENT_DEPENDENCY_AMBIGUOUS",

  DEPENDENCY_TOOL_UNAVAILABLE:
    "DEPLOYMENT_DEPENDENCY_TOOL_UNAVAILABLE",

  DEPENDENCY_INSTALL_FAILED:
    "DEPLOYMENT_DEPENDENCY_INSTALL_FAILED",

  BUILD_MANIFEST_MISSING:
    "DEPLOYMENT_BUILD_MANIFEST_MISSING",

  BUILD_MANIFEST_INVALID:
    "DEPLOYMENT_BUILD_MANIFEST_INVALID",

  BUILD_SCRIPT_MISSING:
    "DEPLOYMENT_BUILD_SCRIPT_MISSING",

  BUILD_FAILED:
    "DEPLOYMENT_BUILD_FAILED",
};
/* -------------------------------------------------------
 * PROJECT DEPLOYMENT MESSAGES
 * ----------------------------------------------------- */

export const PROJECT_DEPLOYMENT_MESSAGES = {
  GIT_INSPECTION_SUCCESS:
    "Project Git repository inspected successfully.",

  GIT_INSPECTION_FAILED:
    "Project Git repository inspection failed.",

  GIT_UPDATE_CHECK_SUCCESS:
    "Project deployment updates checked successfully.",

  GIT_UPDATE_CHECK_FAILED:
    "Project deployment update check failed.",

  GIT_FETCH_FAILED:
    "Project Git remote fetch failed.",

  GIT_REPOSITORY_REQUIRED:
    "Project deployment path is not a Git repository.",

  GIT_UPSTREAM_MISSING:
    "Current Git branch does not have an upstream configured.",

  GIT_LOCAL_COMMIT_MISSING:
    "Unable to resolve the local Git commit.",

  GIT_REMOTE_COMMIT_MISSING:
    "Unable to resolve the upstream Git commit.",

  GIT_TRACKING_STATUS_FAILED:
    "Unable to determine Git ahead and behind status.",

  DEPLOYMENT_PREFLIGHT_SUCCESS:
    "Project deployment preflight completed successfully.",

  DEPLOYMENT_PREFLIGHT_FAILED:
    "Project deployment preflight failed.",

  SOURCE_UPDATE_SUCCESS:
    "Project source updated successfully.",

  SOURCE_UPDATE_PREFLIGHT_BLOCKED:
    "Project source update is blocked by deployment preflight.",

  SOURCE_UPDATE_FAILED:
    "Project source update failed.",

  SOURCE_UPDATE_VERIFICATION_FAILED:
    "Project source update verification failed.",

  DEPENDENCY_INSTALL_SUCCESS:
    "Project dependencies installed successfully.",

  DEPENDENCY_LOCKFILE_MISSING:
    "Project does not contain a supported dependency lockfile.",

  DEPENDENCY_LOCKFILE_AMBIGUOUS:
    "Project contains multiple supported dependency lockfiles.",

  DEPENDENCY_PACKAGE_MANAGER_UNAVAILABLE:
    "Required project package manager is not available on the server.",

  DEPENDENCY_INSTALL_FAILED:
    "Project dependency installation failed.",

  PROJECT_NOT_FOUND:
    "Project not found.",

  SERVER_NOT_FOUND:
    "Project server not found.",

  PROJECT_ACCESS_DENIED:
    "You do not have access to this project.",

  SERVER_ACCESS_DENIED:
    "You do not have access to this server.",

  PROJECT_PATH_MISSING:
    "Project deployment path is not configured.",

  BUILD_SUCCESS:
    "Project build completed successfully.",

  BUILD_PACKAGE_JSON_MISSING:
    "Project package.json is missing.",

  BUILD_PACKAGE_JSON_INVALID:
    "Project package.json is invalid.",

  BUILD_SCRIPT_MISSING:
    "Project does not contain a build script.",

  BUILD_FAILED:
    "Project build failed.",

  PROJECT_DETECTION_SUCCESS:
    "Project deployment strategy detected successfully.",

  DEPLOYMENT_STRATEGY_NOT_DETECTED:
    "Project deployment strategy could not be detected.",

  DEPLOYMENT_STRATEGY_AMBIGUOUS:
    "Multiple project deployment strategies were detected.",

  DEPLOYMENT_STRATEGY_INSPECTION_FAILED:
    "Project deployment strategy inspection failed.",
};

/* -------------------------------------------------------
 * GIT REPOSITORY STATES
 * ----------------------------------------------------- */

export const PROJECT_GIT_REPOSITORY_STATES = {
  REPOSITORY:
    "repository",

  NOT_REPOSITORY:
    "not_repository",
};

/* -------------------------------------------------------
 * PROJECT DEPLOYMENT PREFLIGHT BLOCKERS
 * ----------------------------------------------------- */

export const PROJECT_DEPLOYMENT_PREFLIGHT_BLOCKERS = {
  NOT_REPOSITORY:
    "NOT_GIT_REPOSITORY",

  BRANCH_MISSING:
    "CURRENT_BRANCH_MISSING",

  UPSTREAM_MISSING:
    "UPSTREAM_MISSING",

  FETCH_FAILED:
    "GIT_FETCH_FAILED",

  WORKING_TREE_DIRTY:
    "WORKING_TREE_DIRTY",

  LOCAL_COMMIT_MISSING:
    "LOCAL_COMMIT_MISSING",

  REMOTE_COMMIT_MISSING:
    "REMOTE_COMMIT_MISSING",

  TRACKING_STATUS_FAILED:
    "TRACKING_STATUS_FAILED",

  LOCAL_BRANCH_AHEAD:
    "LOCAL_BRANCH_AHEAD",

  BRANCH_DIVERGED:
    "BRANCH_DIVERGED",

  NO_REMOTE_UPDATE:
    "NO_REMOTE_UPDATE",
};