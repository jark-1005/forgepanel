
// backend/modules/domains/parsers/domain-access-log.parser.js

const ACCESS_LOG_PATTERN =
  /^([^|]+)\|([^|]+)\|([A-Z]+)\|([^|]+)\|(\d{3})\|(\d+)\|([\d.]+)$/;

const toIsoTimestamp = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
};

const toFiniteNumber = (value) => {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  return number;
};

export const parseDomainAccessLogLine = (line) => {
  if (typeof line !== "string") {
    return null;
  }

  const normalizedLine =
    line.trim();

  if (!normalizedLine) {
    return null;
  }

  const match =
    normalizedLine.match(
      ACCESS_LOG_PATTERN
    );

  if (!match) {
    return null;
  }

  const [
    ,
    rawTimestamp,
    rawDomain,
    rawMethod,
    rawPath,
    rawStatus,
    rawBandwidthBytes,
    rawResponseTimeSeconds,
  ] = match;

  const timestamp =
    toIsoTimestamp(
      rawTimestamp.trim()
    );

  const domain =
    rawDomain
      .trim()
      .toLowerCase();

  const method =
    rawMethod
      .trim()
      .toUpperCase();

  const path =
    rawPath.trim();

  const status =
    toFiniteNumber(
      rawStatus
    );

  const bandwidthBytes =
    toFiniteNumber(
      rawBandwidthBytes
    );

  const responseTimeSeconds =
    toFiniteNumber(
      rawResponseTimeSeconds
    );

  if (
    !timestamp ||
    !domain ||
    !method ||
    !path ||
    status === null ||
    bandwidthBytes === null ||
    responseTimeSeconds === null
  ) {
    return null;
  }

  return {
    timestamp,
    type: "access",
    domain,
    method,
    path,
    status,
    bandwidthBytes,
    responseTimeMs:
      Math.round(
        responseTimeSeconds * 1000
      ),
  };
};

export const parseDomainAccessLogs = (
  content
) => {
  if (
    typeof content !== "string" ||
    !content.trim()
  ) {
    return [];
  }

  return content
    .split(/\r?\n/)
    .map(
      parseDomainAccessLogLine
    )
    .filter(Boolean);
};

