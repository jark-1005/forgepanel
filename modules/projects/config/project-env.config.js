import {
  PROJECT_ENV_RUNTIME_ACTIONS,
  PROJECT_ENV_WRITE_STRATEGIES,
} from "../constants/project-env.constants.js";

const projectEnvConfig = {
  filename: ".env",

  maxFileSizeBytes:
    256 * 1024,

  maxVariables: 500,

  maxKeyLength: 128,

  maxValueLength:
    64 * 1024,

  maskedValue: "********",

  variableKeyPattern:
    /^[A-Za-z_][A-Za-z0-9_]*$/,

  temporaryFilePrefix:
    ".forgepanel-env-",

  temporaryFileSuffix:
    ".tmp",

  temporaryFileMode:
    "600",

  writeStrategy:
    PROJECT_ENV_WRITE_STRATEGIES
      .ATOMIC_REPLACE,

  defaultApplyRuntime:
    false,

  defaultRuntimeAction:
    PROJECT_ENV_RUNTIME_ACTIONS
      .RELOAD,

  allowedRuntimeActions: [
    PROJECT_ENV_RUNTIME_ACTIONS
      .RELOAD,

    PROJECT_ENV_RUNTIME_ACTIONS
      .RESTART,
  ],

  runtimeVerificationAttempts:
    5,

  runtimeVerificationDelayMs:
    1000,

  sensitiveKeyPatterns: [
    /SECRET/i,
    /TOKEN/i,
    /PASSWORD/i,
    /PASS/i,
    /API[_-]?KEY/i,
    /PRIVATE[_-]?KEY/i,
    /ACCESS[_-]?KEY/i,
    /CLIENT[_-]?SECRET/i,
    /AUTH[_-]?KEY/i,
    /JWT/i,
    /MONGO[_-]?URI/i,
    /DATABASE[_-]?URL/i,
    /DB[_-]?URL/i,
    /CONNECTION[_-]?STRING/i,
    /CREDENTIAL/i,
  ],
};

export {
  projectEnvConfig,
};

export default projectEnvConfig;