import {
  DOMAIN_METRIC_MAX_PATH_LENGTH,
} from "../../modules/domains/constants/domain-metrics.constants.js";

/*
|--------------------------------------------------------------------------
| FORGEPANEL NGINX METRICS LOG FORMAT
|--------------------------------------------------------------------------
|
| Expected format:
|
| $time_iso8601|$host|$request_method|$uri|
| $status|$body_bytes_sent|$request_time
|
| Example:
|
| 2026-07-05T15:42:10+00:00|domain-test.k-loop.in|GET|/api/users|200|1240|0.042
|
*/

const FIELD_COUNT = 7;

/*
|--------------------------------------------------------------------------
| HOSTNAME NORMALIZATION
|--------------------------------------------------------------------------
*/

const normalizeHostname = (
  value
) => {
  if (typeof value !== "string") {
    return null;
  }

  const hostname = value
    .trim()
    .toLowerCase()
    .replace(/\.$/, "");

  if (!hostname) {
    return null;
  }

  if (hostname.length > 253) {
    return null;
  }

  if (
    hostname.includes("/") ||
    hostname.includes("\\") ||
    hostname.includes("|") ||
    /\s/.test(hostname)
  ) {
    return null;
  }

  const labels = hostname.split(".");

  for (const label of labels) {
    if (
      !label ||
      label.length > 63 ||
      !/^[a-z0-9-]+$/.test(label) ||
      label.startsWith("-") ||
      label.endsWith("-")
    ) {
      return null;
    }
  }

  return hostname;
};

/*
|--------------------------------------------------------------------------
| HTTP METHOD NORMALIZATION
|--------------------------------------------------------------------------
|
| The service layer owns final method grouping.
|
| The parser only validates the raw token shape.
|
*/

const normalizeMethod = (
  value
) => {
  if (typeof value !== "string") {
    return null;
  }

  const method = value
    .trim()
    .toUpperCase();

  if (
    !method ||
    method.length > 32 ||
    !/^[A-Z]+$/.test(method)
  ) {
    return null;
  }

  return method;
};

/*
|--------------------------------------------------------------------------
| URI NORMALIZATION
|--------------------------------------------------------------------------
|
| Nginx `$uri` should normally contain only the normalized URI path.
|
| The parser still applies defensive validation.
|
*/

const normalizeUri = (
  value
) => {
  if (typeof value !== "string") {
    return null;
  }

  let uri = value.trim();

  if (!uri) {
    uri = "/";
  }

  if (
    uri.includes("\n") ||
    uri.includes("\r") ||
    uri.includes("|")
  ) {
    return null;
  }

  if (!uri.startsWith("/")) {
    uri = `/${uri}`;
  }

  if (
    uri.length >
    DOMAIN_METRIC_MAX_PATH_LENGTH
  ) {
    uri = uri.slice(
      0,
      DOMAIN_METRIC_MAX_PATH_LENGTH
    );
  }

  return uri;
};

/*
|--------------------------------------------------------------------------
| HTTP STATUS PARSER
|--------------------------------------------------------------------------
*/

const parseStatusCode = (
  value
) => {
  if (
    typeof value !== "string" ||
    !/^\d{3}$/.test(value.trim())
  ) {
    return null;
  }

  const status = Number.parseInt(
    value,
    10
  );

  if (
    status < 100 ||
    status > 599
  ) {
    return null;
  }

  return status;
};

/*
|--------------------------------------------------------------------------
| NON-NEGATIVE INTEGER PARSER
|--------------------------------------------------------------------------
*/

const parseNonNegativeInteger = (
  value
) => {
  if (
    typeof value !== "string" ||
    !/^\d+$/.test(value.trim())
  ) {
    return null;
  }

  const number = Number(value);

  if (
    !Number.isSafeInteger(number) ||
    number < 0
  ) {
    return null;
  }

  return number;
};

/*
|--------------------------------------------------------------------------
| REQUEST TIME PARSER
|--------------------------------------------------------------------------
|
| Nginx `$request_time` is expressed in seconds with millisecond resolution.
|
| Example:
|
| 0.042 -> 42 ms
| 1.250 -> 1250 ms
|
*/

const parseRequestTimeMs = (
  value
) => {
  if (
    typeof value !== "string"
  ) {
    return null;
  }

  const normalized = value.trim();

  if (
    !/^(?:\d+|\d+\.\d+)$/.test(
      normalized
    )
  ) {
    return null;
  }

  const seconds = Number(normalized);

  if (
    !Number.isFinite(seconds) ||
    seconds < 0
  ) {
    return null;
  }

  const milliseconds =
    seconds * 1000;

  if (
    !Number.isFinite(milliseconds) ||
    milliseconds >
      Number.MAX_SAFE_INTEGER
  ) {
    return null;
  }

  return milliseconds;
};

/*
|--------------------------------------------------------------------------
| TIMESTAMP PARSER
|--------------------------------------------------------------------------
*/

const parseTimestamp = (
  value
) => {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();

  if (!normalized) {
    return null;
  }

  const timestamp = new Date(
    normalized
  );

  if (
    Number.isNaN(
      timestamp.getTime()
    )
  ) {
    return null;
  }

  return timestamp;
};

/*
|--------------------------------------------------------------------------
| PARSE NGINX METRIC LOG LINE
|--------------------------------------------------------------------------
|
| Invalid lines return null.
|
| The worker intentionally skips malformed traffic lines rather than failing
| the complete collection batch.
|
*/

export const parseNginxMetricLogLine = (
  line
) => {
  if (
    typeof line !== "string" ||
    !line
  ) {
    return null;
  }

  const fields = line.split("|");

  if (
    fields.length !== FIELD_COUNT
  ) {
    return null;
  }

  const [
    rawTimestamp,
    rawHostname,
    rawMethod,
    rawUri,
    rawStatus,
    rawBandwidthBytes,
    rawRequestTime,
  ] = fields;

  const timestamp =
    parseTimestamp(rawTimestamp);

  const domainName =
    normalizeHostname(rawHostname);

  const method =
    normalizeMethod(rawMethod);

  const path =
    normalizeUri(rawUri);

  const status =
    parseStatusCode(rawStatus);

  const bandwidthBytes =
    parseNonNegativeInteger(
      rawBandwidthBytes
    );

  const responseTimeMs =
    parseRequestTimeMs(
      rawRequestTime
    );

  if (
    !timestamp ||
    !domainName ||
    !method ||
    !path ||
    status === null ||
    bandwidthBytes === null ||
    responseTimeMs === null
  ) {
    return null;
  }

  return {
    timestamp,
    domainName,
    method,
    path,
    status,
    bandwidthBytes,
    responseTimeMs,
  };
};

/*
|--------------------------------------------------------------------------
| PARSE MULTIPLE NGINX METRIC LOG LINES
|--------------------------------------------------------------------------
|
| Convenience helper for audits and future ingestion adapters.
|
*/

export const parseNginxMetricLogLines = (
  lines
) => {
  if (!Array.isArray(lines)) {
    throw new Error(
      "Nginx metric log lines must be an array"
    );
  }

  const entries = [];

  for (const line of lines) {
    const entry =
      parseNginxMetricLogLine(line);

    if (entry) {
      entries.push(entry);
    }
  }

  return entries;
};