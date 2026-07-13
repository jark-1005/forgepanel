import projectRuntimeService from "./project-runtime.service.js";
import sshManager from "../../../integrations/ssh/ssh.manager.js";

import { projectFileConfig } from "../config/project-file.config.js";
import {
  PROJECT_FILE_FAILURE_CODES,
  PROJECT_FILE_MESSAGES,
  PROJECT_FILE_STATUS_CODES,
} from "../constants/project-file.constants.js";
import {
  resolveProjectFilePath,
  resolveProjectFileMutationPath,
} from "../utils/project-file-path.util.js";

const createProjectFileContentError = (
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
  `'${String(value).replaceAll("'", `'\\''`)}'`;

const buildFileReadCommand = (
  deploymentPath,
  targetPath
) => {
  const quotedDeploymentPath =
    quoteShellArgument(deploymentPath);

  const quotedTargetPath =
    quoteShellArgument(targetPath);

  const maxReadBytes =
    projectFileConfig.maxReadBytes;

  return [
    `ROOT=${quotedDeploymentPath}`,
    `TARGET=${quotedTargetPath}`,
    'if [ ! -e "$TARGET" ]; then exit 44; fi',
    'if [ ! -f "$TARGET" ]; then exit 46; fi',
    'ROOT_REAL=$(realpath -- "$ROOT") || exit 47',
    'TARGET_REAL=$(realpath -- "$TARGET") || exit 47',
    'case "$TARGET_REAL" in "$ROOT_REAL"|"$ROOT_REAL"/*) ;; *) exit 49 ;; esac',
    'SIZE=$(stat -c %s -- "$TARGET_REAL") || exit 47',
    `if [ "$SIZE" -gt ${maxReadBytes} ]; then exit 48; fi`,
    'printf "%s\\0" "$SIZE"',
    'cat -- "$TARGET_REAL"',
  ].join("; ");
};


const encodeFileContent = (content) =>
  Buffer.from(content, "utf8")
    .toString("base64");

const buildFileWriteCommand = (
  deploymentPath,
  targetPath,
  encodedContent,
  expectedSize
) => {
  const quotedDeploymentPath =
    quoteShellArgument(deploymentPath);

  const quotedTargetPath =
    quoteShellArgument(targetPath);

  const quotedContent =
    quoteShellArgument(encodedContent);

  return [
    `ROOT=${quotedDeploymentPath}`,
    `TARGET=${quotedTargetPath}`,
    `CONTENT=${quotedContent}`,
    'if [ ! -e "$TARGET" ]; then exit 44; fi',
    'if [ ! -f "$TARGET" ]; then exit 46; fi',
    'ROOT_REAL=$(realpath -- "$ROOT") || exit 47',
    'TARGET_REAL=$(realpath -- "$TARGET") || exit 47',
    'case "$TARGET_REAL" in "$ROOT_REAL"|"$ROOT_REAL"/*) ;; *) exit 49 ;; esac',
    'printf "%s" "$CONTENT" | base64 -d > "$TARGET_REAL" || exit 55',
    'WRITTEN_SIZE=$(stat -c %s -- "$TARGET_REAL") || exit 55',
    `if [ "$WRITTEN_SIZE" -ne ${expectedSize} ]; then exit 55; fi`,
    'printf "%s" "$WRITTEN_SIZE"',
  ].join("; ");
};

const mapFileWriteResult = (result) => {
  if (result.exitCode === 44) {
    throw createProjectFileContentError(
      PROJECT_FILE_MESSAGES.FILE_NOT_FOUND,
      PROJECT_FILE_FAILURE_CODES.FILE_NOT_FOUND
    );
  }

  if (result.exitCode === 46) {
    throw createProjectFileContentError(
      PROJECT_FILE_MESSAGES.NOT_A_FILE,
      PROJECT_FILE_FAILURE_CODES.NOT_A_FILE
    );
  }

  if (result.exitCode === 49) {
    throw createProjectFileContentError(
      PROJECT_FILE_MESSAGES.PATH_ESCAPE_DETECTED,
      PROJECT_FILE_FAILURE_CODES.PATH_ESCAPE_DETECTED
    );
  }

  if (result.exitCode !== 0) {
    throw createProjectFileContentError(
      PROJECT_FILE_MESSAGES.FILE_WRITE_FAILED,
      PROJECT_FILE_FAILURE_CODES.FILE_WRITE_FAILED
    );
  }
};

const normalizeExecutionResult = (result) => ({
  stdout: typeof result?.stdout === "string" ? result.stdout : "",
  stderr: typeof result?.stderr === "string" ? result.stderr : "",
  exitCode:
    Number.isInteger(result?.exitCode)
      ? result.exitCode
      : Number.isInteger(result?.code)
        ? result.code
        : 0,
});

const parseFileContentOutput = (stdout) => {
  const separatorIndex = stdout.indexOf("\0");

  if (separatorIndex === -1) {
    throw createProjectFileContentError(
      PROJECT_FILE_MESSAGES.FILE_READ_FAILED,
      PROJECT_FILE_FAILURE_CODES.FILE_READ_FAILED
    );
  }

  const rawSize = stdout.slice(0, separatorIndex);
  const content = stdout.slice(separatorIndex + 1);
  const size = Number.parseInt(rawSize, 10);

  if (!Number.isFinite(size)) {
    throw createProjectFileContentError(
      PROJECT_FILE_MESSAGES.FILE_READ_FAILED,
      PROJECT_FILE_FAILURE_CODES.FILE_READ_FAILED
    );
  }

  return {
    size,
    content,
  };
};

export const projectFileContentService = {
  async getProjectFileContent(projectId, input = {}, user) {
    const runtimeContext =
      await projectRuntimeService.getRuntimeContext(projectId, user);

    const deploymentPath = runtimeContext.project?.deploymentPath;

    const { relativePath, targetPath } = resolveProjectFilePath(
      deploymentPath,
      input.path
    );

    const command = buildFileReadCommand(
      deploymentPath,
      targetPath
    );

    let executionResult;

    try {
      executionResult = await sshManager.executeStream(
        runtimeContext.server,
        command
      );
    } catch (error) {
      const exitCode = error?.exitCode ?? error?.code;

      if (exitCode === 44) {
        throw createProjectFileContentError(
          PROJECT_FILE_MESSAGES.FILE_NOT_FOUND,
          PROJECT_FILE_FAILURE_CODES.FILE_NOT_FOUND
        );
      }

      if (exitCode === 46) {
        throw createProjectFileContentError(
          PROJECT_FILE_MESSAGES.NOT_A_FILE,
          PROJECT_FILE_FAILURE_CODES.NOT_A_FILE
        );
      }

      if (exitCode === 48) {
        throw createProjectFileContentError(
          PROJECT_FILE_MESSAGES.FILE_TOO_LARGE,
          PROJECT_FILE_FAILURE_CODES.FILE_TOO_LARGE
        );
      }

      if (exitCode === 49) {
        throw createProjectFileContentError(
          PROJECT_FILE_MESSAGES.PATH_ESCAPE_DETECTED,
          PROJECT_FILE_FAILURE_CODES.PATH_ESCAPE_DETECTED
        );
      }

      throw createProjectFileContentError(
        PROJECT_FILE_MESSAGES.FILE_READ_FAILED,
        PROJECT_FILE_FAILURE_CODES.FILE_READ_FAILED
      );
    }

    const result = normalizeExecutionResult(executionResult);

    if (result.exitCode === 44) {
      throw createProjectFileContentError(
        PROJECT_FILE_MESSAGES.FILE_NOT_FOUND,
        PROJECT_FILE_FAILURE_CODES.FILE_NOT_FOUND
      );
    }

    if (result.exitCode === 46) {
      throw createProjectFileContentError(
        PROJECT_FILE_MESSAGES.NOT_A_FILE,
        PROJECT_FILE_FAILURE_CODES.NOT_A_FILE
      );
    }

    if (result.exitCode === 48) {
      throw createProjectFileContentError(
        PROJECT_FILE_MESSAGES.FILE_TOO_LARGE,
        PROJECT_FILE_FAILURE_CODES.FILE_TOO_LARGE
      );
    }

    if (result.exitCode === 49) {
      throw createProjectFileContentError(
        PROJECT_FILE_MESSAGES.PATH_ESCAPE_DETECTED,
        PROJECT_FILE_FAILURE_CODES.PATH_ESCAPE_DETECTED
      );
    }

    if (result.exitCode !== 0) {
      throw createProjectFileContentError(
        PROJECT_FILE_MESSAGES.FILE_READ_FAILED,
        PROJECT_FILE_FAILURE_CODES.FILE_READ_FAILED
      );
    }

    const parsedContent = parseFileContentOutput(result.stdout);

    return {
      path: relativePath,
      size: parsedContent.size,
      content: parsedContent.content,
    };
  },

  async updateProjectFileContent(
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
      relativePath,
      targetPath,
    } = resolveProjectFileMutationPath(
        deploymentPath,
        input.path
      );

    const content =
      typeof input.content === "string"
        ? input.content
        : "";

    const contentSize =
      Buffer.byteLength(
        content,
        "utf8"
      );

    if (
      contentSize >
      projectFileConfig.maxWriteBytes
    ) {
      throw createProjectFileContentError(
        PROJECT_FILE_MESSAGES.FILE_WRITE_TOO_LARGE,
        PROJECT_FILE_FAILURE_CODES.FILE_WRITE_TOO_LARGE
      );
    }

    const encodedContent =
      encodeFileContent(content);

    const command =
      buildFileWriteCommand(
        deploymentPath,
        targetPath,
        encodedContent,
        contentSize
      );

    let executionResult;

    try {
      executionResult =
        await sshManager.executeStream(
          runtimeContext.server,
          command
        );
    } catch {
      throw createProjectFileContentError(
        PROJECT_FILE_MESSAGES.FILE_WRITE_FAILED,
        PROJECT_FILE_FAILURE_CODES.FILE_WRITE_FAILED
      );
    }

    const result =
      normalizeExecutionResult(
        executionResult
      );

    mapFileWriteResult(result);

    const writtenSize =
      Number.parseInt(
        result.stdout,
        10
      );

    if (
      !Number.isFinite(writtenSize) ||
      writtenSize !== contentSize
    ) {
      throw createProjectFileContentError(
        PROJECT_FILE_MESSAGES.FILE_WRITE_FAILED,
        PROJECT_FILE_FAILURE_CODES.FILE_WRITE_FAILED
      );
    }

    return {
      path: relativePath,
      size: writtenSize,
    };
  },
};

