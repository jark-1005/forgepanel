export const DOMAIN_METRIC_INTERVALS = Object.freeze({
  MINUTE: "minute",
  HOUR: "hour",
  DAY: "day",
});

export const DOMAIN_METRIC_INTERVAL_VALUES = Object.freeze(
  Object.values(DOMAIN_METRIC_INTERVALS)
);

/*
|--------------------------------------------------------------------------
| METRIC BUCKET DURATIONS
|--------------------------------------------------------------------------
|
| Duration of every supported metric interval in milliseconds.
|
| Used by the Domain Metrics service for deterministic UTC bucket creation.
|
*/

export const DOMAIN_METRIC_BUCKET_MS = Object.freeze({
  [DOMAIN_METRIC_INTERVALS.MINUTE]: 60 * 1000,
  [DOMAIN_METRIC_INTERVALS.HOUR]: 60 * 60 * 1000,
  [DOMAIN_METRIC_INTERVALS.DAY]: 24 * 60 * 60 * 1000,
});

/*
|--------------------------------------------------------------------------
| HTTP STATUS GROUPS
|--------------------------------------------------------------------------
*/

export const DOMAIN_METRIC_STATUS_GROUPS = Object.freeze({
  SUCCESS: "2xx",
  REDIRECTION: "3xx",
  CLIENT_ERROR: "4xx",
  SERVER_ERROR: "5xx",
});

export const DOMAIN_METRIC_STATUS_GROUP_VALUES = Object.freeze(
  Object.values(DOMAIN_METRIC_STATUS_GROUPS)
);

/*
|--------------------------------------------------------------------------
| HTTP METHODS
|--------------------------------------------------------------------------
|
| Unknown or uncommon HTTP methods are aggregated into OTHER.
|
*/

export const DOMAIN_METRIC_METHODS = Object.freeze({
  GET: "GET",
  POST: "POST",
  PUT: "PUT",
  PATCH: "PATCH",
  DELETE: "DELETE",
  HEAD: "HEAD",
  OPTIONS: "OPTIONS",
  OTHER: "OTHER",
});

export const DOMAIN_METRIC_METHOD_VALUES = Object.freeze(
  Object.values(DOMAIN_METRIC_METHODS)
);

/*
|--------------------------------------------------------------------------
| METRIC RANGE DEFAULTS
|--------------------------------------------------------------------------
|
| Default query windows used by the metrics APIs.
|
| Values are expressed in milliseconds.
|
*/

export const DOMAIN_METRIC_RANGE_MS = Object.freeze({
  ONE_HOUR: 60 * 60 * 1000,
  SIX_HOURS: 6 * 60 * 60 * 1000,
  TWELVE_HOURS: 12 * 60 * 60 * 1000,
  ONE_DAY: 24 * 60 * 60 * 1000,
  SEVEN_DAYS: 7 * 24 * 60 * 60 * 1000,
  THIRTY_DAYS: 30 * 24 * 60 * 60 * 1000,
});

/*
|--------------------------------------------------------------------------
| METRIC QUERY DEFAULTS
|--------------------------------------------------------------------------
*/

export const DOMAIN_METRIC_DEFAULT_INTERVAL =
  DOMAIN_METRIC_INTERVALS.MINUTE;

export const DOMAIN_METRIC_DEFAULT_RANGE_MS =
  DOMAIN_METRIC_RANGE_MS.ONE_DAY;

export const DOMAIN_METRIC_MAX_RANGE_MS =
  DOMAIN_METRIC_RANGE_MS.THIRTY_DAYS;

/*
|--------------------------------------------------------------------------
| TOP PATH LIMITS
|--------------------------------------------------------------------------
|
| Limits path cardinality returned by traffic APIs.
|
| Bucket-level path pruning is performed by the metrics service.
|
*/

export const DOMAIN_METRIC_DEFAULT_TOP_PATHS_LIMIT = 10;

export const DOMAIN_METRIC_MAX_TOP_PATHS_LIMIT = 100;

export const DOMAIN_METRIC_MAX_PATHS_PER_BUCKET = 250;

/*
|--------------------------------------------------------------------------
| PATH NORMALIZATION
|--------------------------------------------------------------------------
|
| Maximum stored URI path length.
|
| Protects metric documents from malformed or extremely large request URIs.
|
*/

export const DOMAIN_METRIC_MAX_PATH_LENGTH = 2048;

/*
|--------------------------------------------------------------------------
| METRIC NUMERIC DEFAULTS
|--------------------------------------------------------------------------
*/

export const DOMAIN_METRIC_ZERO_STATUS_CODES = Object.freeze({
  "2xx": 0,
  "3xx": 0,
  "4xx": 0,
  "5xx": 0,
});

export const DOMAIN_METRIC_ZERO_METHODS = Object.freeze({
  GET: 0,
  POST: 0,
  PUT: 0,
  PATCH: 0,
  DELETE: 0,
  HEAD: 0,
  OPTIONS: 0,
  OTHER: 0,
});

export const DOMAIN_METRIC_ZERO_RESPONSE_TIME = Object.freeze({
  totalMs: 0,
  averageMs: 0,
  maxMs: 0,
});