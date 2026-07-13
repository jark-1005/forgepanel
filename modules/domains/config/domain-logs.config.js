// backend/modules/domains/config/domain-logs.config.js

import { DOMAIN_LOG_LIMITS } from "../constants/domain-logs.constants.js";

const ACCESS_LOG_PATH =
  process.env.FORGEPANEL_NGINX_ACCESS_LOG_PATH ||
  "/var/log/nginx/forgepanel-access.log";

const ERROR_LOG_PATH =
  process.env.FORGEPANEL_NGINX_ERROR_LOG_PATH ||
  "/var/log/nginx/error.log";

export const DOMAIN_LOG_PATHS = Object.freeze({
  ACCESS: ACCESS_LOG_PATH,
  ERROR: ERROR_LOG_PATH,
});

export const DOMAIN_LOG_READ_CONFIG = Object.freeze({
  DEFAULT_WINDOW_LINES: DOMAIN_LOG_LIMITS.DEFAULT_READ_WINDOW_LINES,
  MAX_WINDOW_LINES: DOMAIN_LOG_LIMITS.MAX_READ_WINDOW_LINES,
});

export const getDomainLogPath = (type) => {
  switch (type) {
    case "access":
      return DOMAIN_LOG_PATHS.ACCESS;

    case "error":
      return DOMAIN_LOG_PATHS.ERROR;

    default:
      return null;
  }
};