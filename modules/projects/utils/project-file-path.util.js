import path from "node:path";

import { projectFileConfig } from "../config/project-file.config.js";

import {
  PROJECT_FILE_FAILURE_CODES,
  PROJECT_FILE_MESSAGES,
  PROJECT_FILE_STATUS_CODES,
} from "../constants/project-file.constants.js";

const createProjectFilePathError = (
  message,
  failureCode,
  statusCode
) => {
  const error = new Error(message);

  error.failureCode = failureCode;
  error.statusCode = statusCode;

  return error;
};

const throwProjectFilePathError = (
  messageKey,
  failureCodeKey = messageKey
) => {
  throw createProjectFilePathError(
    PROJECT_FILE_MESSAGES[messageKey],
    PROJECT_FILE_FAILURE_CODES[
      failureCodeKey
    ],
    PROJECT_FILE_STATUS_CODES[
      failureCodeKey
    ]
  );
};

const normalizeDeploymentPath = (
  deploymentPath
) => {
  if (
    typeof deploymentPath !== "string" ||
    deploymentPath.trim().length === 0
  ) {
    throwProjectFilePathError(
      "INVALID_FILE_PATH"
    );
  }

  if (deploymentPath.includes("\0")) {
    throwProjectFilePathError(
      "INVALID_FILE_PATH"
    );
  }

  return path.posix.resolve(
    deploymentPath.trim()
  );
};

const isProjectPathContained = (
  projectRoot,
  targetPath
) =>
  targetPath === projectRoot ||
  targetPath.startsWith(
    `${projectRoot}/`
  );

export const normalizeProjectFilePath = (
  requestedPath = ""
) => {
  if (typeof requestedPath !== "string") {
    throwProjectFilePathError(
      "INVALID_FILE_PATH"
    );
  }

  if (
    requestedPath.length >
    projectFileConfig.maxPathLength
  ) {
    throwProjectFilePathError(
      "INVALID_FILE_PATH"
    );
  }

  if (requestedPath.includes("\0")) {
    throwProjectFilePathError(
      "INVALID_FILE_PATH"
    );
  }

  const normalizedSeparators =
    requestedPath
      .replaceAll("\\", "/")
      .trim();

  if (
    path.posix.isAbsolute(
      normalizedSeparators
    ) ||
    /^[a-zA-Z]:\//.test(
      normalizedSeparators
    )
  ) {
    throwProjectFilePathError(
      "INVALID_FILE_PATH"
    );
  }

  if (
    normalizedSeparators === "" ||
    normalizedSeparators === "."
  ) {
    return "";
  }

  return path.posix.normalize(
    normalizedSeparators
  );
};

export const resolveProjectFilePath = (
  deploymentPath,
  requestedPath = ""
) => {
  const projectRoot =
    normalizeDeploymentPath(
      deploymentPath
    );

  const relativePath =
    normalizeProjectFilePath(
      requestedPath
    );

  const targetPath =
    path.posix.resolve(
      projectRoot,
      relativePath
    );

  if (
    !isProjectPathContained(
      projectRoot,
      targetPath
    )
  ) {
    throwProjectFilePathError(
      "PATH_ESCAPE_DETECTED"
    );
  }

  return {
    projectRoot,
    relativePath,
    targetPath,
  };
};

export const resolveProjectFileMutationPath = (
  deploymentPath,
  requestedPath
) => {
  const resolved =
    resolveProjectFilePath(
      deploymentPath,
      requestedPath
    );

  if (
    resolved.relativePath === "" ||
    resolved.targetPath ===
      resolved.projectRoot
  ) {
    throwProjectFilePathError(
      "ROOT_MUTATION_FORBIDDEN"
    );
  }

  const parentRelativePath =
    path.posix.dirname(
      resolved.relativePath
    ) === "."
      ? ""
      : path.posix.dirname(
          resolved.relativePath
        );

  const parentTargetPath =
    path.posix.resolve(
      resolved.projectRoot,
      parentRelativePath
    );

  if (
    !isProjectPathContained(
      resolved.projectRoot,
      parentTargetPath
    )
  ) {
    throwProjectFilePathError(
      "PATH_ESCAPE_DETECTED"
    );
  }

  return {
    ...resolved,
    parentRelativePath,
    parentTargetPath,
  };
};

export const joinProjectFileRelativePath = (
  parentPath = "",
  fileName = ""
) => {
  const normalizedParent =
    normalizeProjectFilePath(
      parentPath
    );

  if (
    typeof fileName !== "string" ||
    fileName.length === 0
  ) {
    return normalizedParent;
  }

  const joinedPath =
    normalizedParent
      ? path.posix.join(
          normalizedParent,
          fileName
        )
      : fileName;

  return normalizeProjectFilePath(
    joinedPath
  );
};
