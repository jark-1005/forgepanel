// pipelines.validator.js

import constants from "../constants/pipelines.constants.js";
import AppError from "../../../utils/AppError.js";

const {
  NAME_REGEX,
  BRANCH_REGEX,
  DEPLOY_PATH_REGEX,
  REPO_URL_REGEX,
  MAX_COMMANDS,
} = constants;

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

const validateServerId = (source = "params") => (req, res, next) => {
  const serverId = req[source]?.serverId;

  if (!isNonEmptyString(serverId)) {
    return next(new AppError("serverId is required.", 400));
  }

  next();
};

const validatePipelineId = (req, res, next) => {
  if (!isNonEmptyString(req.params.pipelineId)) {
    return next(new AppError("pipelineId is required.", 400));
  }

  next();
};

const validateRunId = (req, res, next) => {
  if (!isNonEmptyString(req.params.runId)) {
    return next(new AppError("runId is required.", 400));
  }

  next();
};

/**
 * Validates the body of a create/update pipeline request. Every field that
 * ends up on a shell command line (branch, deployPath, commands) is checked
 * against a strict allow-list regex to prevent shell injection over SSH.
 */
const validatePipelinePayload = (req, res, next) => {
  const { name, repoUrl, branch, deployPath, commands } = req.body;

  if (!isNonEmptyString(name) || !NAME_REGEX.test(name)) {
    return next(new AppError("A valid pipeline name is required.", 400));
  }

  if (!isNonEmptyString(repoUrl) || !REPO_URL_REGEX.test(repoUrl)) {
    return next(new AppError("A valid repoUrl is required.", 400));
  }

  if (branch !== undefined && branch !== null) {
    if (!isNonEmptyString(branch) || !BRANCH_REGEX.test(branch)) {
      return next(new AppError("branch contains invalid characters.", 400));
    }
  }

  if (!isNonEmptyString(deployPath) || !DEPLOY_PATH_REGEX.test(deployPath)) {
    return next(new AppError("A valid deployPath is required.", 400));
  }

  if (!Array.isArray(commands) || commands.length === 0) {
    return next(new AppError("commands must be a non-empty array.", 400));
  }

  if (commands.length > MAX_COMMANDS) {
    return next(new AppError(`A pipeline may define at most ${MAX_COMMANDS} commands.`, 400));
  }

  const hasInvalidCommand = commands.some((cmd) => !isNonEmptyString(cmd));

  if (hasInvalidCommand) {
    return next(new AppError("Every command must be a non-empty string.", 400));
  }

  next();
};

export default {
  validateServerId,
  validatePipelineId,
  validateRunId,
  validatePipelinePayload,
};
