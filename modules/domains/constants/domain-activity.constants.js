export const DOMAIN_ACTIVITY_ACTIONS = Object.freeze({
  CREATED: "domain.created",
  UPDATED: "domain.updated",
  RENAMED: "domain.renamed",

  ENABLED: "domain.enabled",
  DISABLED: "domain.disabled",

  REMOVING: "domain.removing",
  REMOVED: "domain.removed",
  REMOVE_FAILED: "domain.remove_failed",

  RETRYING: "domain.retrying",
  RETRIED: "domain.retried",
  RETRY_FAILED: "domain.retry_failed",

  HEALTH_CHECKED: "domain.health_checked",
  DRIFT_DETECTED: "domain.drift_detected",

  REPAIRING: "domain.repairing",
  REPAIRED: "domain.repaired",
  REPAIR_FAILED: "domain.repair_failed",
});

export const DOMAIN_ACTIVITY_STATUSES = Object.freeze({
  PROCESSING: "processing",
  SUCCESS: "success",
  WARNING: "warning",
  FAILED: "failed",
});

export const DOMAIN_ACTIVITY_ACTOR_TYPES = Object.freeze({
  USER: "user",
  SYSTEM: "system",
  WORKER: "worker",
  API: "api",
});

/*
|--------------------------------------------------------------------------
| DOMAIN ACTIVITY ACTION VALUES
|--------------------------------------------------------------------------
|
| Used by the Domain Activity service to validate machine-readable actions.
|
*/

export const DOMAIN_ACTIVITY_ACTION_VALUES = Object.freeze(
  Object.values(DOMAIN_ACTIVITY_ACTIONS)
);

/*
|--------------------------------------------------------------------------
| DOMAIN ACTIVITY STATUS VALUES
|--------------------------------------------------------------------------
*/

export const DOMAIN_ACTIVITY_STATUS_VALUES = Object.freeze(
  Object.values(DOMAIN_ACTIVITY_STATUSES)
);

/*
|--------------------------------------------------------------------------
| DOMAIN ACTIVITY ACTOR TYPE VALUES
|--------------------------------------------------------------------------
*/

export const DOMAIN_ACTIVITY_ACTOR_TYPE_VALUES = Object.freeze(
  Object.values(DOMAIN_ACTIVITY_ACTOR_TYPES)
);

/*
|--------------------------------------------------------------------------
| DOMAIN ACTIVITY DEFAULT PAGINATION
|--------------------------------------------------------------------------
*/

export const DOMAIN_ACTIVITY_PAGINATION = Object.freeze({
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 25,
  MAX_LIMIT: 100,
});