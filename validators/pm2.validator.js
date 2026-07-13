// pm2.validator.js

import constants from "../constants/pm2.constants.js";
import AppError from "../../../utils/AppError.js";

const { APP_NAME_REGEX, MAX_LOG_LINES } = constants;

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * @param {"params"|"body"} source - where to read serverId from
 */
const validateServerId = (source = "params") => (req, res, next) => {
  const serverId = req[source]?.serverId;

  if (!isNonEmptyString(serverId)) {
    return next(new AppError("serverId is required.", 400));
  }

  next();
};

/**
 * @param {"params"|"body"} source - where to read appName from
 */
const validateAppName = (source = "params") => (req, res, next) => {
  const appName = req[source]?.appName;

  if (!isNonEmptyString(appName)) {
    return next(new AppError("appName is required.", 400));
  }

  if (!APP_NAME_REGEX.test(appName)) {
    return next(
      new AppError(
        "appName may only contain letters, numbers, underscores and hyphens.",
        400
      )
    );
  }

  next();
};

const validateLogLines = (req, res, next) => {
  if (req.query.lines === undefined) return next();

  const lines = Number(req.query.lines);

  if (!Number.isInteger(lines) || lines <= 0 || lines > MAX_LOG_LINES) {
    return next(
      new AppError(`lines must be an integer between 1 and ${MAX_LOG_LINES}.`, 400)
    );
  }

  next();
};

export default { validateServerId, validateAppName, validateLogLines };
