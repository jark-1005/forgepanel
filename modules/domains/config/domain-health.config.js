
const parsePositiveInteger = (
  value,
  fallback
) => {
  const parsed =
    Number.parseInt(
      value,
      10
    );

  if (
    !Number.isFinite(parsed) ||
    parsed <= 0
  ) {
    return fallback;
  }

  return parsed;
};

const parseBoolean = (
  value,
  fallback
) => {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return fallback;
  }

  return [
    "1",
    "true",
    "yes",
    "on",
  ].includes(
    String(value)
      .trim()
      .toLowerCase()
  );
};

export default {
  enabled:
    parseBoolean(
      process.env
        .DOMAIN_HEALTH_ENABLED,
      true
    ),

  intervalMs:
    parsePositiveInteger(
      process.env
        .DOMAIN_HEALTH_INTERVAL_MS,
      60_000
    ),

  concurrency:
    parsePositiveInteger(
      process.env
        .DOMAIN_HEALTH_CONCURRENCY,
      3
    ),

  batchSize:
    parsePositiveInteger(
      process.env
        .DOMAIN_HEALTH_BATCH_SIZE,
      100
    ),

  staleAfterMs:
    parsePositiveInteger(
      process.env
        .DOMAIN_HEALTH_STALE_AFTER_MS,
      5 * 60_000
    ),

  repairEnabled:
    parseBoolean(
      process.env
        .DOMAIN_HEALTH_REPAIR_ENABLED,
      false
    ),
};

