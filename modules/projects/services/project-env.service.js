import projectRuntimeService from "./project-runtime.service.js";

import sshManager from "../../../integrations/ssh/ssh.manager.js";

import pm2Manager from "../../../integrations/pm2/pm2.manager.js";

import {
  PROJECT_ENV_FAILURE_CODES,
  PROJECT_ENV_MESSAGES,
  PROJECT_ENV_STATUS_CODES,
  PROJECT_ENV_RUNTIME_ACTIONS,
  PROJECT_ENV_RUNTIME_STATUSES,
  PROJECT_ENV_WRITE_STRATEGIES,
} from "../constants/project-env.constants.js";

import projectEnvConfig from "../config/project-env.config.js";

import {
  parseProjectEnvironment,
  upsertProjectEnvironmentVariable,
  deleteProjectEnvironmentVariable,
} from "../parsers/project-env.parser.js";

const createProjectEnvError = (
  messageKey
) => {
  const error =
    new Error(
      PROJECT_ENV_MESSAGES[
        messageKey
      ]
    );

  error.failureCode =
    PROJECT_ENV_FAILURE_CODES[
      messageKey
    ];

  error.statusCode =
    PROJECT_ENV_STATUS_CODES[
      messageKey
    ] ?? 500;

  return error;
};

const throwProjectEnvServiceError = (
  messageKey
) => {
  throw createProjectEnvError(
    messageKey
  );
};

const quoteShellArgument = (
  value
) =>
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
    Number.isInteger(
      result?.exitCode
    )
      ? result.exitCode
      : Number.isInteger(
          result?.code
        )
        ? result.code
        : 0,
});

const delay = (
  milliseconds
) =>
  new Promise(
    (resolve) =>
      setTimeout(
        resolve,
        milliseconds
      )
  );

const resolveProjectEnvironmentContext =
  async (
    projectId,
    user,
    failureMessageKey
  ) => {
    const runtimeContext =
      await projectRuntimeService
        .getRuntimeContext(
          projectId,
          user
        );

    const deploymentPath =
      runtimeContext.project
        ?.deploymentPath;

    if (
      typeof deploymentPath !==
        "string" ||
      deploymentPath.trim().length === 0
    ) {
      throwProjectEnvServiceError(
        failureMessageKey
      );
    }

    return {
      runtimeContext,

      projectRoot:
        deploymentPath.trim(),
    };
  };

const buildEnvironmentReadCommand = (
  projectRoot
) => {
  const quotedProjectRoot =
    quoteShellArgument(projectRoot);

  const quotedEnvironmentFilename =
    quoteShellArgument(
      projectEnvConfig.filename
    );

  const maximumSize =
    Number(
      projectEnvConfig
        .maxFileSizeBytes
    );

  return [
    `ROOT=${quotedProjectRoot}`,

    `ENV_NAME=${quotedEnvironmentFilename}`,

    'ROOT_REAL=$(realpath -- "$ROOT") || exit 47',

    'ENV_PATH="$ROOT/$ENV_NAME"',

    'if [ ! -e "$ENV_PATH" ] && [ ! -L "$ENV_PATH" ]; then exit 64; fi',

    'ENV_REAL=$(realpath -- "$ENV_PATH") || exit 67',

    'case "$ENV_REAL" in "$ROOT_REAL"|"$ROOT_REAL"/*) ;; *) exit 66 ;; esac',

    'if [ ! -f "$ENV_REAL" ]; then exit 65; fi',

    'ENV_SIZE=$(wc -c < "$ENV_REAL") || exit 67',

    `if [ "$ENV_SIZE" -gt ${maximumSize} ]; then exit 68; fi`,

    'cat -- "$ENV_REAL" || exit 67',
  ].join("; ");
};

const buildEnvironmentAtomicWriteCommand = (
  projectRoot,
  content
) => {
  const quotedProjectRoot =
    quoteShellArgument(
      projectRoot
    );

  const quotedEnvironmentFilename =
    quoteShellArgument(
      projectEnvConfig.filename
    );

  const quotedContent =
    quoteShellArgument(
      content
    );

  const quotedTemporaryPrefix =
    quoteShellArgument(
      projectEnvConfig
        .temporaryFilePrefix
    );

  const quotedTemporarySuffix =
    quoteShellArgument(
      projectEnvConfig
        .temporaryFileSuffix
    );

  const quotedFileMode =
    quoteShellArgument(
      projectEnvConfig
        .temporaryFileMode
    );

  const maximumSize =
    Number(
      projectEnvConfig
        .maxFileSizeBytes
    );

  return [
    `ROOT=${quotedProjectRoot}`,

    `ENV_NAME=${quotedEnvironmentFilename}`,

    `ENV_CONTENT=${quotedContent}`,

    `TEMP_PREFIX=${quotedTemporaryPrefix}`,

    `TEMP_SUFFIX=${quotedTemporarySuffix}`,

    `FILE_MODE=${quotedFileMode}`,

    'ROOT_REAL=$(realpath -- "$ROOT") || exit 87',

    'ENV_PATH="$ROOT/$ENV_NAME"',

    'if [ ! -e "$ENV_PATH" ] && [ ! -L "$ENV_PATH" ]; then exit 84; fi',

    'ENV_REAL=$(realpath -- "$ENV_PATH") || exit 87',

    'case "$ENV_REAL" in "$ROOT_REAL"|"$ROOT_REAL"/*) ;; *) exit 86 ;; esac',

    'if [ ! -f "$ENV_REAL" ]; then exit 85; fi',

    'ENV_SIZE=$(printf "%s" "$ENV_CONTENT" | wc -c) || exit 87',

    `if [ "$ENV_SIZE" -gt ${maximumSize} ]; then exit 88; fi`,

    'TEMP_TEMPLATE="$ROOT_REAL/${TEMP_PREFIX}XXXXXX${TEMP_SUFFIX}"',

    'TEMP_PATH=$(mktemp -- "$TEMP_TEMPLATE") || exit 89',

    'cleanup_env_temp() { rm -f -- "$TEMP_PATH"; }',

    'trap cleanup_env_temp EXIT HUP INT TERM',

    'printf "%s" "$ENV_CONTENT" > "$TEMP_PATH" || exit 90',

    'chmod "$FILE_MODE" "$TEMP_PATH" || exit 91',

    'sync "$TEMP_PATH" || exit 90',

    'mv -f -- "$TEMP_PATH" "$ENV_REAL" || exit 92',

    'TEMP_PATH=""',

    'trap - EXIT HUP INT TERM',

    'sync "$ROOT_REAL" || exit 93',

    'exit 0',
  ].join("; ");
};

const mapEnvironmentReadResult = (
  result
) => {
  if (result.exitCode === 64) {
    throwProjectEnvServiceError(
      "ENV_NOT_FOUND"
    );
  }

  if (result.exitCode === 65) {
    throwProjectEnvServiceError(
      "ENV_NOT_A_FILE"
    );
  }

  if (result.exitCode === 66) {
    throwProjectEnvServiceError(
      "ENV_PATH_ESCAPE_DETECTED"
    );
  }

  if (result.exitCode === 68) {
    throwProjectEnvServiceError(
      "ENV_TOO_LARGE"
    );
  }

  if (result.exitCode !== 0) {
    throwProjectEnvServiceError(
      "ENV_READ_FAILED"
    );
  }
};

const mapEnvironmentAtomicWriteResult = (
  result
) => {
  if (result.exitCode === 84) {
    throwProjectEnvServiceError(
      "ENV_NOT_FOUND"
    );
  }

  if (result.exitCode === 85) {
    throwProjectEnvServiceError(
      "ENV_NOT_A_FILE"
    );
  }

  if (result.exitCode === 86) {
    throwProjectEnvServiceError(
      "ENV_PATH_ESCAPE_DETECTED"
    );
  }

  if (result.exitCode === 88) {
    throwProjectEnvServiceError(
      "ENV_RESULT_TOO_LARGE"
    );
  }

  if (result.exitCode === 89) {
    throwProjectEnvServiceError(
      "ENV_TEMP_FILE_CREATE_FAILED"
    );
  }

  if (result.exitCode === 90) {
    throwProjectEnvServiceError(
      "ENV_TEMP_FILE_WRITE_FAILED"
    );
  }

  if (result.exitCode === 91) {
    throwProjectEnvServiceError(
      "ENV_TEMP_FILE_PERMISSION_FAILED"
    );
  }

  if (result.exitCode === 92) {
    throwProjectEnvServiceError(
      "ENV_ATOMIC_REPLACE_FAILED"
    );
  }

  if (result.exitCode === 93) {
    throwProjectEnvServiceError(
      "ENV_WRITE_FAILED"
    );
  }

  if (result.exitCode !== 0) {
    throwProjectEnvServiceError(
      "ENV_WRITE_FAILED"
    );
  }
};

const executeEnvironmentRead =
  async (
    runtimeContext,
    projectRoot
  ) => {
    const command =
      buildEnvironmentReadCommand(
        projectRoot
      );

    let executionResult;

    try {
      executionResult =
        await sshManager.executeStream(
          runtimeContext.server,
          command
        );
    } catch (error) {
      const result =
        normalizeExecutionResult(
          error
        );

      if (result.exitCode !== 0) {
        mapEnvironmentReadResult(
          result
        );
      }

      throwProjectEnvServiceError(
        "ENV_READ_FAILED"
      );
    }

    const result =
      normalizeExecutionResult(
        executionResult
      );

    mapEnvironmentReadResult(
      result
    );

    return result.stdout;
  };

const executeEnvironmentAtomicWrite =
  async (
    runtimeContext,
    projectRoot,
    content
  ) => {
    const command =
      buildEnvironmentAtomicWriteCommand(
        projectRoot,
        content
      );

    let executionResult;

    try {
      executionResult =
        await sshManager.executeStream(
          runtimeContext.server,
          command
        );
    } catch (error) {
      const result =
        normalizeExecutionResult(
          error
        );

      if (result.exitCode !== 0) {
        mapEnvironmentAtomicWriteResult(
          result
        );
      }

      throwProjectEnvServiceError(
        "ENV_WRITE_FAILED"
      );
    }

    const result =
      normalizeExecutionResult(
        executionResult
      );

    mapEnvironmentAtomicWriteResult(
      result
    );
  };

const parseEnvironmentRecords = (
  content
) => {
  try {
    return parseProjectEnvironment(
      content
    );
  } catch (error) {
    if (
      error?.code ===
      "ENV_VARIABLE_LIMIT_EXCEEDED"
    ) {
      throwProjectEnvServiceError(
        "ENV_VARIABLE_LIMIT_EXCEEDED"
      );
    }

    throwProjectEnvServiceError(
      "ENV_PARSE_FAILED"
    );
  }
};

const mutateEnvironmentVariable = (
  content,
  key,
  value
) => {
  try {
    return upsertProjectEnvironmentVariable(
      content,
      key,
      value
    );
  } catch (error) {
    if (
      error?.code ===
      "ENV_DUPLICATE_KEY"
    ) {
      throwProjectEnvServiceError(
        "ENV_DUPLICATE_KEY"
      );
    }

    if (
      error?.code ===
      "ENV_VARIABLE_LIMIT_EXCEEDED"
    ) {
      throwProjectEnvServiceError(
        "ENV_VARIABLE_LIMIT_EXCEEDED"
      );
    }

    if (
      error?.code ===
      "ENV_RESULT_TOO_LARGE"
    ) {
      throwProjectEnvServiceError(
        "ENV_RESULT_TOO_LARGE"
      );
    }

    throwProjectEnvServiceError(
      "ENV_MUTATION_FAILED"
    );
  }
};

const deleteEnvironmentVariable = (
  content,
  key
) => {
  try {
    return deleteProjectEnvironmentVariable(
      content,
      key
    );
  } catch (error) {
    if (
      error?.code ===
      "ENV_DUPLICATE_KEY"
    ) {
      throwProjectEnvServiceError(
        "ENV_DUPLICATE_KEY"
      );
    }

    if (
      error?.code ===
      "ENV_VARIABLE_NOT_FOUND"
    ) {
      throwProjectEnvServiceError(
        "ENV_VARIABLE_NOT_FOUND"
      );
    }

    if (
      error?.code ===
      "ENV_VARIABLE_LIMIT_EXCEEDED"
    ) {
      throwProjectEnvServiceError(
        "ENV_VARIABLE_LIMIT_EXCEEDED"
      );
    }

    if (
      error?.code ===
      "ENV_RESULT_TOO_LARGE"
    ) {
      throwProjectEnvServiceError(
        "ENV_RESULT_TOO_LARGE"
      );
    }

    throwProjectEnvServiceError(
      "ENV_DELETE_FAILED"
    );
  }
};

const normalizeRuntimeOptions = (
  options = {}
) => {
  const applyRuntime =
    options?.applyRuntime ??
    projectEnvConfig
      .defaultApplyRuntime;

  const runtimeAction =
    options?.runtimeAction;

  if (!applyRuntime) {
    if (
      runtimeAction !== undefined &&
      runtimeAction !== null &&
      runtimeAction !==
        PROJECT_ENV_RUNTIME_ACTIONS.NONE
    ) {
      throwProjectEnvServiceError(
        "ENV_RUNTIME_ACTION_INVALID"
      );
    }

    return {
      applyRuntime: false,

      runtimeAction:
        PROJECT_ENV_RUNTIME_ACTIONS
          .NONE,
    };
  }

  const resolvedRuntimeAction =
    runtimeAction ??
    projectEnvConfig
      .defaultRuntimeAction;

  if (
    !projectEnvConfig
      .allowedRuntimeActions
      .includes(
        resolvedRuntimeAction
      )
  ) {
    throwProjectEnvServiceError(
      "ENV_RUNTIME_ACTION_INVALID"
    );
  }

  return {
    applyRuntime: true,

    runtimeAction:
      resolvedRuntimeAction,
  };
};

const createRuntimeNotRequestedResult =
  () => ({
    requested: false,

    action:
      PROJECT_ENV_RUNTIME_ACTIONS.NONE,

    status:
      PROJECT_ENV_RUNTIME_STATUSES
        .NOT_REQUESTED,

    runtime: null,
  });

const verifyAppliedRuntime =
  async (
    projectId,
    user
  ) => {
    const attempts =
      Math.max(
        1,
        Number(
          projectEnvConfig
            .runtimeVerificationAttempts
        ) || 1
      );

    const delayMilliseconds =
      Math.max(
        0,
        Number(
          projectEnvConfig
            .runtimeVerificationDelayMs
        ) || 0
      );

    let lastRuntime = null;

    for (
      let attempt = 1;
      attempt <= attempts;
      attempt += 1
    ) {
      try {
        lastRuntime =
          await projectRuntimeService
            .getRuntime(
              projectId,
              user
            );

        if (
          lastRuntime?.status ===
            "online" &&
          lastRuntime
            ?.portListening === true
        ) {
          return lastRuntime;
        }
      } catch {
        lastRuntime = null;
      }

      if (
        attempt < attempts &&
        delayMilliseconds > 0
      ) {
        await delay(
          delayMilliseconds
        );
      }
    }

    throwProjectEnvServiceError(
      "ENV_RUNTIME_VERIFICATION_FAILED"
    );
  };

const applyEnvironmentRuntime =
  async (
    projectId,
    user,
    runtimeOptions,
    runtimeContext,
    projectRoot
  ) => {
    if (
      !runtimeOptions.applyRuntime
    ) {
      return createRuntimeNotRequestedResult();
    }

    const processName =
      runtimeContext.project
        ?.pm2Name;

    if (
      typeof processName !== "string" ||
      processName.trim().length === 0
    ) {
      throwProjectEnvServiceError(
        "ENV_RUNTIME_APPLY_FAILED"
      );
    }

    try {
      if (
        runtimeOptions.runtimeAction ===
        PROJECT_ENV_RUNTIME_ACTIONS.RELOAD
      ) {
        await pm2Manager
          .reloadWithEnvironment(
            runtimeContext.server,
            processName.trim(),
            projectRoot
          );
      }
      else if (
        runtimeOptions.runtimeAction ===
        PROJECT_ENV_RUNTIME_ACTIONS.RESTART
      ) {
        await pm2Manager
          .restartWithEnvironment(
            runtimeContext.server,
            processName.trim(),
            projectRoot
          );
      }
      else {
        throwProjectEnvServiceError(
          "ENV_RUNTIME_ACTION_INVALID"
        );
      }
    } catch (error) {
      if (
        error?.failureCode ===
        PROJECT_ENV_FAILURE_CODES
          .ENV_RUNTIME_ACTION_INVALID
      ) {
        throw error;
      }

      throwProjectEnvServiceError(
        "ENV_RUNTIME_APPLY_FAILED"
      );
    }

    const runtime =
      await verifyAppliedRuntime(
        projectId,
        user
      );

    return {
      requested: true,

      action:
        runtimeOptions.runtimeAction,

      status:
        PROJECT_ENV_RUNTIME_STATUSES
          .APPLIED,

      runtime,
    };
  };

const createMutationResponse = (
  runtimeContext,
  projectId,
  mutation,
  runtimeResult
) => ({
  projectId:
    String(
      runtimeContext.project._id ??
      projectId
    ),

  filename:
    projectEnvConfig.filename,

  action:
    mutation.action,

  variable:
    mutation.record,

  writeStrategy:
    PROJECT_ENV_WRITE_STRATEGIES
      .ATOMIC_REPLACE,

  runtime:
    runtimeResult,
});

const projectEnvService = {
  async getProjectEnvironment(
    projectId,
    user
  ) {
    const {
      runtimeContext,
      projectRoot,
    } =
      await resolveProjectEnvironmentContext(
        projectId,
        user,
        "ENV_READ_FAILED"
      );

    const content =
      await executeEnvironmentRead(
        runtimeContext,
        projectRoot
      );

    const variables =
      parseEnvironmentRecords(
        content
      );

    return {
      projectId:
        String(
          runtimeContext.project._id ??
          projectId
        ),

      filename:
        projectEnvConfig.filename,

      count:
        variables.length,

      variables,
    };
  },

  async upsertProjectEnvironmentVariable(
    projectId,
    key,
    value,
    options = {},
    user
  ) {
    const runtimeOptions =
      normalizeRuntimeOptions(
        options
      );

    const {
      runtimeContext,
      projectRoot,
    } =
      await resolveProjectEnvironmentContext(
        projectId,
        user,
        "ENV_MUTATION_FAILED"
      );

    const content =
      await executeEnvironmentRead(
        runtimeContext,
        projectRoot
      );

    const mutation =
      mutateEnvironmentVariable(
        content,
        key,
        value
      );

    await executeEnvironmentAtomicWrite(
      runtimeContext,
      projectRoot,
      mutation.content
    );

    const runtimeResult =
      await applyEnvironmentRuntime(
        projectId,
        user,
        runtimeOptions,
        runtimeContext,
        projectRoot
      );

    return createMutationResponse(
      runtimeContext,
      projectId,
      mutation,
      runtimeResult
    );
  },

  async deleteProjectEnvironmentVariable(
    projectId,
    key,
    options = {},
    user
  ) {
    const runtimeOptions =
      normalizeRuntimeOptions(
        options
      );

    const {
      runtimeContext,
      projectRoot,
    } =
      await resolveProjectEnvironmentContext(
        projectId,
        user,
        "ENV_DELETE_FAILED"
      );

    const content =
      await executeEnvironmentRead(
        runtimeContext,
        projectRoot
      );

    const mutation =
      deleteEnvironmentVariable(
        content,
        key
      );

    await executeEnvironmentAtomicWrite(
      runtimeContext,
      projectRoot,
      mutation.content
    );

    const runtimeResult =
      await applyEnvironmentRuntime(
        projectId,
        user,
        runtimeOptions,
        runtimeContext,
        projectRoot
      );

    return createMutationResponse(
      runtimeContext,
      projectId,
      mutation,
      runtimeResult
    );
  },
};

export default projectEnvService;