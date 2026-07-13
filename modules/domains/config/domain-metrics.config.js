import {
  DOMAIN_METRIC_INTERVALS,
} from "../constants/domain-metrics.constants.js";

/*
|--------------------------------------------------------------------------
| ENVIRONMENT NUMBER PARSER
|--------------------------------------------------------------------------
|
| Reads positive integer environment values safely.
|
| Invalid, zero, negative, or missing values fall back to the configured
| production-safe default.
|
*/

const parsePositiveInteger = (
  value,
  fallback
) => {
  const parsed = Number.parseInt(value, 10);

  if (
    !Number.isSafeInteger(parsed) ||
    parsed <= 0
  ) {
    return fallback;
  }

  return parsed;
};

/*
|--------------------------------------------------------------------------
| ENVIRONMENT BOOLEAN PARSER
|--------------------------------------------------------------------------
*/

const parseBoolean = (
  value,
  fallback
) => {
  if (typeof value !== "string") {
    return fallback;
  }

  const normalized = value
    .trim()
    .toLowerCase();

  if (
    normalized === "true" ||
    normalized === "1" ||
    normalized === "yes"
  ) {
    return true;
  }

  if (
    normalized === "false" ||
    normalized === "0" ||
    normalized === "no"
  ) {
    return false;
  }

  return fallback;
};

/*
|--------------------------------------------------------------------------
| DOMAIN METRICS CONFIGURATION
|--------------------------------------------------------------------------
*/

const domainMetricsConfig = Object.freeze({
  /*
  |--------------------------------------------------------------------------
  | WORKER
  |--------------------------------------------------------------------------
  */

  workerEnabled: parseBoolean(
    process.env.DOMAIN_METRICS_WORKER_ENABLED,
    true
  ),

  workerIntervalMs: parsePositiveInteger(
    process.env.DOMAIN_METRICS_WORKER_INTERVAL_MS,
    15 * 1000
  ),

  /*
  |--------------------------------------------------------------------------
  | NGINX ACCESS LOG
  |--------------------------------------------------------------------------
  */

  accessLogPath:
    process.env.DOMAIN_METRICS_ACCESS_LOG_PATH?.trim() ||
    "/var/log/nginx/forgepanel-access.log",

  /*
  |--------------------------------------------------------------------------
  | LOG COLLECTION
  |--------------------------------------------------------------------------
  |
  | `readChunkBytes`
  |
  | Maximum bytes read from the Nginx access log in one filesystem read.
  |
  | `maxBatchLines`
  |
  | Maximum complete log lines processed during one worker cycle.
  |
  | `maxCyclesPerRun`
  |
  | Prevents one worker tick from monopolizing the Node.js process when a
  | large access-log backlog exists.
  |
  */

  readChunkBytes: parsePositiveInteger(
    process.env.DOMAIN_METRICS_READ_CHUNK_BYTES,
    256 * 1024
  ),

  maxBatchLines: parsePositiveInteger(
    process.env.DOMAIN_METRICS_MAX_BATCH_LINES,
    5000
  ),

  maxCyclesPerRun: parsePositiveInteger(
    process.env.DOMAIN_METRICS_MAX_CYCLES_PER_RUN,
    10
  ),

  /*
  |--------------------------------------------------------------------------
  | AGGREGATION
  |--------------------------------------------------------------------------
  */

  collectionInterval:
    DOMAIN_METRIC_INTERVALS.MINUTE,

  /*
  |--------------------------------------------------------------------------
  | RETENTION
  |--------------------------------------------------------------------------
  |
  | Retention is handled explicitly by the metrics worker/service.
  |
  | MongoDB TTL is intentionally not used because each metric interval may
  | have a different retention policy.
  |
  */

  retentionDays: Object.freeze({
    [DOMAIN_METRIC_INTERVALS.MINUTE]:
      parsePositiveInteger(
        process.env.DOMAIN_METRICS_MINUTE_RETENTION_DAYS,
        30
      ),

    [DOMAIN_METRIC_INTERVALS.HOUR]:
      parsePositiveInteger(
        process.env.DOMAIN_METRICS_HOUR_RETENTION_DAYS,
        180
      ),

    [DOMAIN_METRIC_INTERVALS.DAY]:
      parsePositiveInteger(
        process.env.DOMAIN_METRICS_DAY_RETENTION_DAYS,
        730
      ),
  }),

  /*
  |--------------------------------------------------------------------------
  | COLLECTION SAFETY LIMITS
  |--------------------------------------------------------------------------
  */

  maxPendingBytes: parsePositiveInteger(
    process.env.DOMAIN_METRICS_MAX_PENDING_BYTES,
    1024 * 1024
  ),

  maxLogLineBytes: parsePositiveInteger(
    process.env.DOMAIN_METRICS_MAX_LOG_LINE_BYTES,
    16 * 1024
  ),
});

export default domainMetricsConfig;