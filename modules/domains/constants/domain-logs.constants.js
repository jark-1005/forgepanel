// backend/modules/domains/constants/domain-logs.constants.js

export const DOMAIN_LOG_TYPES = Object.freeze({
  ACCESS: "access",
  ERROR: "error",
});

export const DOMAIN_LOG_TYPE_VALUES = Object.freeze(
  Object.values(DOMAIN_LOG_TYPES)
);

export const DOMAIN_LOG_STATUS_GROUPS = Object.freeze({
  INFORMATIONAL: "1xx",
  SUCCESS: "2xx",
  REDIRECTION: "3xx",
  CLIENT_ERROR: "4xx",
  SERVER_ERROR: "5xx",
});

export const DOMAIN_LOG_STATUS_GROUP_VALUES = Object.freeze(
  Object.values(DOMAIN_LOG_STATUS_GROUPS)
);

export const DOMAIN_LOG_METHODS = Object.freeze({
  GET: "GET",
  POST: "POST",
  PUT: "PUT",
  PATCH: "PATCH",
  DELETE: "DELETE",
  HEAD: "HEAD",
  OPTIONS: "OPTIONS",
  CONNECT: "CONNECT",
  TRACE: "TRACE",
});

export const DOMAIN_LOG_METHOD_VALUES = Object.freeze(
  Object.values(DOMAIN_LOG_METHODS)
);

export const DOMAIN_LOG_LEVELS = Object.freeze({
  DEBUG: "debug",
  INFO: "info",
  NOTICE: "notice",
  WARN: "warn",
  ERROR: "error",
  CRIT: "crit",
  ALERT: "alert",
  EMERG: "emerg",
});

export const DOMAIN_LOG_LEVEL_VALUES = Object.freeze(
  Object.values(DOMAIN_LOG_LEVELS)
);

export const DOMAIN_LOG_LIMITS = Object.freeze({
  DEFAULT_LOG_LIMIT: 100,
  MAX_LOG_LIMIT: 500,

  DEFAULT_TAIL_LINES: 50,
  MAX_TAIL_LINES: 500,

  MAX_SEARCH_LENGTH: 200,

  DEFAULT_READ_WINDOW_LINES: 2000,
  MAX_READ_WINDOW_LINES: 5000,
});

export const DOMAIN_LOG_DEFAULTS = Object.freeze({
  TYPE: null,
  STATUS: null,
  METHOD: null,
  SEARCH: null,
  LIMIT: DOMAIN_LOG_LIMITS.DEFAULT_LOG_LIMIT,
  TAIL_LINES: DOMAIN_LOG_LIMITS.DEFAULT_TAIL_LINES,
});

export const DOMAIN_LOG_STATUS_CODE = Object.freeze({
  MIN: 100,
  MAX: 599,
});

export const DOMAIN_LOG_STATUS_GROUP_RANGES = Object.freeze({
  "1xx": Object.freeze({
    min: 100,
    max: 199,
  }),

  "2xx": Object.freeze({
    min: 200,
    max: 299,
  }),

  "3xx": Object.freeze({
    min: 300,
    max: 399,
  }),

  "4xx": Object.freeze({
    min: 400,
    max: 499,
  }),

  "5xx": Object.freeze({
    min: 500,
    max: 599,
  }),
});

export const DOMAIN_LOG_SOURCE = Object.freeze({
  NGINX_ACCESS: "nginx-access",
  NGINX_ERROR: "nginx-error",
});

export const DOMAIN_LOG_SORT_ORDER = Object.freeze({
  NEWEST_FIRST: "newest-first",
});