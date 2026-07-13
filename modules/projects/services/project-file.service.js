import projectRuntimeService from "./project-runtime.service.js";

import sshManager from "../../../integrations/ssh/ssh.manager.js";

import {
  PROJECT_FILE_FAILURE_CODES,
  PROJECT_FILE_MESSAGES,
  PROJECT_FILE_STATUS_CODES,
} from "../constants/project-file.constants.js";

import {
  parseProjectFileRecords,
} from "../parsers/project-file.parser.js";

import {
  resolveProjectFilePath,
  resolveProjectFileMutationPath,
} from "../utils/project-file-path.util.js";

const createProjectFileError = (
  message,
  failureCode
) => {
  const error = new Error(message);

  error.failureCode = failureCode;

  error.statusCode =
    PROJECT_FILE_STATUS_CODES[
      Object.keys(
        PROJECT_FILE_FAILURE_CODES
      ).find(
        (key) =>
          PROJECT_FILE_FAILURE_CODES[key] ===
          failureCode
      )
    ] ?? 500;

  return error;
};

const quoteShellArgument = (value) =>
  `'${String(value).replaceAll(
    "'",
    `'\\''`
  )}'`;

const normalizeExecutionResult = (
  result
) => ({
  stdout:
    typeof result?.stdout === "string"
      ? result.stdout
      : "",

  stderr:
    typeof result?.stderr === "string"
      ? result.stderr
      : "",

  exitCode:
    Number.isInteger(result?.exitCode)
      ? result.exitCode
      : Number.isInteger(result?.code)
        ? result.code
        : 0,
});

const throwProjectFileServiceError = (
  messageKey,
  failureCodeKey = messageKey
) => {
  throw createProjectFileError(
    PROJECT_FILE_MESSAGES[messageKey],
    PROJECT_FILE_FAILURE_CODES[
      failureCodeKey
    ]
  );
};

const buildDirectoryListCommand = (
  projectRoot,
  targetPath
) => {
  const quotedProjectRoot =
    quoteShellArgument(projectRoot);

  const quotedTargetPath =
    quoteShellArgument(targetPath);

  return [
    `ROOT=${quotedProjectRoot}`,
    `TARGET=${quotedTargetPath}`,
    'ROOT_REAL=$(realpath -- "$ROOT") || exit 47',
    'if [ ! -e "$TARGET" ]; then exit 44; fi',
    'TARGET_REAL=$(realpath -- "$TARGET") || exit 47',
    'case "$TARGET_REAL" in "$ROOT_REAL"|"$ROOT_REAL"/*) ;; *) exit 49 ;; esac',
    'if [ ! -d "$TARGET" ]; then exit 45; fi',
    'find "$TARGET" -mindepth 1 -maxdepth 1 -printf "%y\\0%s\\0%T@\\0%f\\0"',
  ].join("; ");
};

const buildCreateCommand = ({
  projectRoot,
  parentTargetPath,
  targetPath,
  type,
}) => {
  const quotedProjectRoot =
    quoteShellArgument(projectRoot);

  const quotedParentPath =
    quoteShellArgument(parentTargetPath);

  const quotedTargetPath =
    quoteShellArgument(targetPath);

  const createCommand =
    type === "directory"
      ? 'mkdir -- "$TARGET" || exit 54'
      : ': > "$TARGET" || exit 53';

  return [
    `ROOT=${quotedProjectRoot}`,
    `PARENT=${quotedParentPath}`,
    `TARGET=${quotedTargetPath}`,

    'ROOT_REAL=$(realpath -- "$ROOT") || exit 47',

    'if [ ! -e "$PARENT" ]; then exit 50; fi',
    'if [ ! -d "$PARENT" ]; then exit 51; fi',

    'PARENT_REAL=$(realpath -- "$PARENT") || exit 47',

    'case "$PARENT_REAL" in "$ROOT_REAL"|"$ROOT_REAL"/*) ;; *) exit 49 ;; esac',

    'if [ -e "$TARGET" ] || [ -L "$TARGET" ]; then exit 52; fi',

    createCommand,

    'TYPE=$(find "$TARGET" -mindepth 0 -maxdepth 0 -printf "%y") || exit 47',
    'SIZE=$(find "$TARGET" -mindepth 0 -maxdepth 0 -printf "%s") || exit 47',
    'MODIFIED=$(find "$TARGET" -mindepth 0 -maxdepth 0 -printf "%T@") || exit 47',
    'NAME=$(basename -- "$TARGET") || exit 47',

    'printf "%s\\0%s\\0%s\\0%s\\0" "$TYPE" "$SIZE" "$MODIFIED" "$NAME"',
  ].join("; ");
};

const buildMoveCommand = ({
  projectRoot,
  sourceTargetPath,
  destinationParentTargetPath,
  destinationTargetPath,
}) => {
  const quotedProjectRoot =
    quoteShellArgument(projectRoot);

  const quotedSourcePath =
    quoteShellArgument(sourceTargetPath);

  const quotedDestinationParentPath =
    quoteShellArgument(
      destinationParentTargetPath
    );

  const quotedDestinationPath =
    quoteShellArgument(
      destinationTargetPath
    );

  return [
    `ROOT=${quotedProjectRoot}`,
    `SOURCE=${quotedSourcePath}`,
    `DEST_PARENT=${quotedDestinationParentPath}`,
    `DEST=${quotedDestinationPath}`,

    'ROOT_REAL=$(realpath -- "$ROOT") || exit 47',

    'if [ ! -e "$SOURCE" ] && [ ! -L "$SOURCE" ]; then exit 55; fi',

    'SOURCE_REAL=$(realpath -- "$SOURCE") || exit 47',

    'case "$SOURCE_REAL" in "$ROOT_REAL"|"$ROOT_REAL"/*) ;; *) exit 49 ;; esac',

    'if [ "$SOURCE_REAL" = "$ROOT_REAL" ]; then exit 58; fi',

    'if [ ! -e "$DEST_PARENT" ]; then exit 50; fi',

    'if [ ! -d "$DEST_PARENT" ]; then exit 51; fi',

    'DEST_PARENT_REAL=$(realpath -- "$DEST_PARENT") || exit 47',

    'case "$DEST_PARENT_REAL" in "$ROOT_REAL"|"$ROOT_REAL"/*) ;; *) exit 49 ;; esac',

    'case "$DEST_PARENT_REAL" in "$SOURCE_REAL"|"$SOURCE_REAL"/*) exit 57 ;; esac',

    'if [ -e "$DEST" ] || [ -L "$DEST" ]; then exit 56; fi',

    'mv -- "$SOURCE" "$DEST" || exit 59',

    'TYPE=$(find "$DEST" -mindepth 0 -maxdepth 0 -printf "%y") || exit 47',
    'SIZE=$(find "$DEST" -mindepth 0 -maxdepth 0 -printf "%s") || exit 47',
    'MODIFIED=$(find "$DEST" -mindepth 0 -maxdepth 0 -printf "%T@") || exit 47',
    'NAME=$(basename -- "$DEST") || exit 47',

    'printf "%s\\0%s\\0%s\\0%s\\0" "$TYPE" "$SIZE" "$MODIFIED" "$NAME"',
  ].join("; ");
};

const buildDeleteCommand = ({
  projectRoot,
  targetPath,
}) => {
  const quotedProjectRoot =
    quoteShellArgument(projectRoot);

  const quotedTargetPath =
    quoteShellArgument(targetPath);

  return [
    `ROOT=${quotedProjectRoot}`,
    `TARGET=${quotedTargetPath}`,
    'ROOT_REAL=$(realpath -- "$ROOT") || exit 47',
    'if [ ! -e "$TARGET" ] && [ ! -L "$TARGET" ]; then exit 60; fi',
    'if [ -L "$TARGET" ]; then rm -- "$TARGET" || exit 62; printf "%s" "symlink"; exit 0; fi',
    'TARGET_REAL=$(realpath -- "$TARGET") || exit 47',
    'case "$TARGET_REAL" in "$ROOT_REAL"|"$ROOT_REAL"/*) ;; *) exit 49 ;; esac',
    'if [ "$TARGET_REAL" = "$ROOT_REAL" ]; then exit 58; fi',
    'if [ -f "$TARGET_REAL" ]; then rm -- "$TARGET_REAL" || exit 62; printf "%s" "file"; exit 0; fi',
    'if [ -d "$TARGET_REAL" ]; then if [ -n "$(find "$TARGET_REAL" -mindepth 1 -maxdepth 1 -print -quit)" ]; then exit 61; fi; rmdir -- "$TARGET_REAL" || exit 62; printf "%s" "directory"; exit 0; fi',
    'exit 62',
  ].join("; ");
};
const mapDeleteResult = (
  result
) => {
  if (result.exitCode === 49) {
    throwProjectFileServiceError(
      "PATH_ESCAPE_DETECTED"
    );
  }

  if (result.exitCode === 58) {
    throwProjectFileServiceError(
      "ROOT_MUTATION_FORBIDDEN"
    );
  }

  if (result.exitCode === 60) {
    throwProjectFileServiceError(
      "FILE_NOT_FOUND"
    );
  }

  if (result.exitCode === 61) {
    throwProjectFileServiceError(
      "DIRECTORY_NOT_EMPTY"
    );
  }

  if (result.exitCode === 62) {
    throwProjectFileServiceError(
      "FILE_DELETE_FAILED"
    );
  }

  if (result.exitCode !== 0) {
    throwProjectFileServiceError(
      "FILE_DELETE_FAILED"
    );
  }
};
const mapDirectoryListResult = (
  result
) => {
  if (result.exitCode === 44) {
    throwProjectFileServiceError(
      "DIRECTORY_NOT_FOUND"
    );
  }

  if (result.exitCode === 45) {
    throwProjectFileServiceError(
      "NOT_A_DIRECTORY"
    );
  }

  if (result.exitCode === 49) {
    throwProjectFileServiceError(
      "PATH_ESCAPE_DETECTED"
    );
  }

  if (result.exitCode !== 0) {
    throwProjectFileServiceError(
      "DIRECTORY_READ_FAILED"
    );
  }
};

const mapCreateResult = (
  result,
  type
) => {
  if (result.exitCode === 49) {
    throwProjectFileServiceError(
      "PATH_ESCAPE_DETECTED"
    );
  }

  if (result.exitCode === 50) {
    throwProjectFileServiceError(
      "PARENT_DIRECTORY_NOT_FOUND"
    );
  }

  if (result.exitCode === 51) {
    throwProjectFileServiceError(
      "PARENT_NOT_A_DIRECTORY"
    );
  }

  if (result.exitCode === 52) {
    if (type === "directory") {
      throwProjectFileServiceError(
        "DIRECTORY_ALREADY_EXISTS"
      );
    }

    throwProjectFileServiceError(
      "FILE_ALREADY_EXISTS"
    );
  }

  if (result.exitCode === 53) {
    throwProjectFileServiceError(
      "FILE_CREATE_FAILED"
    );
  }

  if (result.exitCode === 54) {
    throwProjectFileServiceError(
      "DIRECTORY_CREATE_FAILED"
    );
  }

  if (result.exitCode !== 0) {
    if (type === "directory") {
      throwProjectFileServiceError(
        "DIRECTORY_CREATE_FAILED"
      );
    }

    throwProjectFileServiceError(
      "FILE_CREATE_FAILED"
    );
  }
};

const mapMoveResult = (
  result
) => {
  if (result.exitCode === 49) {
    throwProjectFileServiceError(
      "PATH_ESCAPE_DETECTED"
    );
  }

  if (result.exitCode === 50) {
    throwProjectFileServiceError(
      "PARENT_DIRECTORY_NOT_FOUND"
    );
  }

  if (result.exitCode === 51) {
    throwProjectFileServiceError(
      "PARENT_NOT_A_DIRECTORY"
    );
  }

  if (result.exitCode === 55) {
    throwProjectFileServiceError(
      "SOURCE_NOT_FOUND"
    );
  }

  if (result.exitCode === 56) {
    throwProjectFileServiceError(
      "DESTINATION_ALREADY_EXISTS"
    );
  }

  if (result.exitCode === 57) {
    throwProjectFileServiceError(
      "MOVE_INTO_SELF_FORBIDDEN"
    );
  }

  if (result.exitCode === 58) {
    throwProjectFileServiceError(
      "ROOT_MUTATION_FORBIDDEN"
    );
  }

  if (result.exitCode === 59) {
    throwProjectFileServiceError(
      "FILE_MOVE_FAILED"
    );
  }

  if (result.exitCode !== 0) {
    throwProjectFileServiceError(
      "FILE_MOVE_FAILED"
    );
  }
};
const parseCreatedRecord = (
  stdout,
  parentRelativePath
) => {
  const records =
    parseProjectFileRecords(
      stdout,
      parentRelativePath
    );

  if (records.length !== 1) {
    throwProjectFileServiceError(
      "FILE_CREATE_FAILED"
    );
  }

  return records[0];
};

const executeCreateMutation = async ({
  runtimeContext,
  resolvedPath,
  type,
}) => {
  const command =
    buildCreateCommand({
      projectRoot:
        resolvedPath.projectRoot,

      parentTargetPath:
        resolvedPath.parentTargetPath,

      targetPath:
        resolvedPath.targetPath,

      type,
    });

  let executionResult;

  try {
    executionResult =
      await sshManager.executeStream(
        runtimeContext.server,
        command
      );
  } catch {
    if (type === "directory") {
      throwProjectFileServiceError(
        "DIRECTORY_CREATE_FAILED"
      );
    }

    throwProjectFileServiceError(
      "FILE_CREATE_FAILED"
    );
  }

  const result =
    normalizeExecutionResult(
      executionResult
    );

  mapCreateResult(
    result,
    type
  );

  return parseCreatedRecord(
    result.stdout,
    resolvedPath.parentRelativePath
  );
};

export const projectFileService = {
  async listProjectFiles(
    projectId,
    input = {},
    user
  ) {
    const runtimeContext =
      await projectRuntimeService
        .getRuntimeContext(
          projectId,
          user
        );

    const deploymentPath =
      runtimeContext.project
        ?.deploymentPath;

    const {
      projectRoot,
      relativePath,
      targetPath,
    } = resolveProjectFilePath(
      deploymentPath,
      input.path ?? ""
    );

    const command =
      buildDirectoryListCommand(
        projectRoot,
        targetPath
      );

    let executionResult;

    try {
      executionResult =
        await sshManager.executeStream(
          runtimeContext.server,
          command
        );
    } catch {
      throwProjectFileServiceError(
        "DIRECTORY_READ_FAILED"
      );
    }

    const result =
      normalizeExecutionResult(
        executionResult
      );

    mapDirectoryListResult(
      result
    );

    return {
      path: relativePath,

      records:
        parseProjectFileRecords(
          result.stdout,
          relativePath
        ),
    };
  },

  async createProjectFile(
    projectId,
    input = {},
    user
  ) {
    const runtimeContext =
      await projectRuntimeService
        .getRuntimeContext(
          projectId,
          user
        );

    const deploymentPath =
      runtimeContext.project
        ?.deploymentPath;

    const resolvedPath =
      resolveProjectFileMutationPath(
        deploymentPath,
        input.path
      );

    const record =
      await executeCreateMutation({
        runtimeContext,
        resolvedPath,
        type: "file",
      });

    return {
      record,
    };
  },

  async createProjectDirectory(
    projectId,
    input = {},
    user
  ) {
    const runtimeContext =
      await projectRuntimeService
        .getRuntimeContext(
          projectId,
          user
        );

    const deploymentPath =
      runtimeContext.project
        ?.deploymentPath;

    const resolvedPath =
      resolveProjectFileMutationPath(
        deploymentPath,
        input.path
      );

    const record =
      await executeCreateMutation({
        runtimeContext,
        resolvedPath,
        type: "directory",
      });

    return {
      record,
    };
  },
  async moveProjectFile(
    projectId,
    input = {},
    user
  ) {
    const runtimeContext =
      await projectRuntimeService
        .getRuntimeContext(
          projectId,
          user
        );

    const deploymentPath =
      runtimeContext.project
        ?.deploymentPath;

    const sourcePath =
      resolveProjectFileMutationPath(
        deploymentPath,
        input.sourcePath
      );

    const destinationPath =
      resolveProjectFileMutationPath(
        deploymentPath,
        input.destinationPath
      );

    const command =
      buildMoveCommand({
        projectRoot:
          sourcePath.projectRoot,

        sourceTargetPath:
          sourcePath.targetPath,

        destinationParentTargetPath:
          destinationPath.parentTargetPath,

        destinationTargetPath:
          destinationPath.targetPath,
      });

    let executionResult;

    try {
      executionResult =
        await sshManager.executeStream(
          runtimeContext.server,
          command
        );
    } catch {
      throwProjectFileServiceError(
        "FILE_MOVE_FAILED"
      );
    }

    const result =
      normalizeExecutionResult(
        executionResult
      );

    mapMoveResult(
      result
    );

    const records =
      parseProjectFileRecords(
        result.stdout,
        destinationPath.parentRelativePath
      );

    if (records.length !== 1) {
      throwProjectFileServiceError(
        "FILE_MOVE_FAILED"
      );
    }

    return {
      sourcePath:
        sourcePath.relativePath,

      destinationPath:
        destinationPath.relativePath,

      record:
        records[0],
    };
  },
  async deleteProjectFile(
    projectId,
    input = {},
    user
  ) {
    const runtimeContext =
      await projectRuntimeService
        .getRuntimeContext(
          projectId,
          user
        );

    const deploymentPath =
      runtimeContext.project
        ?.deploymentPath;

    const resolvedPath =
      resolveProjectFileMutationPath(
        deploymentPath,
        input.path
      );

    const command =
      buildDeleteCommand({
        projectRoot:
          resolvedPath.projectRoot,

        targetPath:
          resolvedPath.targetPath,
      });

    let executionResult;

    try {
      executionResult =
        await sshManager.executeStream(
          runtimeContext.server,
          command
        );
    } catch (error) {
      const result =
        normalizeExecutionResult(error);

      if (result.exitCode !== 0) {
        mapDeleteResult(result);
      }

      throwProjectFileServiceError(
        "FILE_DELETE_FAILED"
      );
    }

    const result =
      normalizeExecutionResult(
        executionResult
      );

    mapDeleteResult(result);

    const deletedType =
      result.stdout.trim();

    if (
      deletedType !== "file" &&
      deletedType !== "directory" &&
      deletedType !== "symlink"
    ) {
      throwProjectFileServiceError(
        "FILE_DELETE_FAILED"
      );
    }

    return {
      path: resolvedPath.relativePath,
      type: deletedType,
    };
  },
};


