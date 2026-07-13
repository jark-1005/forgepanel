
export default {
  DOMAIN_TYPES: {
    PRIMARY: "primary",
    ADDON: "addon",
    SUBDOMAIN: "subdomain",
    ALIAS: "alias",
  },

  DOMAIN_MODES: {
    STATIC: "static",
    PROXY: "proxy",
    REDIRECT: "redirect",
  },

  DOMAIN_STATUS: {
    PENDING: "pending",
    CONFIGURING: "configuring",
    ACTIVE: "active",
    DISABLED: "disabled",
    FAILED: "failed",
    REMOVING: "removing",
  },

  DOMAIN_RUNTIME_HEALTH_STATUS: {
    UNCHECKED: "unchecked",
    CHECKING: "checking",
    HEALTHY: "healthy",
    DEGRADED: "degraded",
    DRIFTED: "drifted",
    FAILED: "failed",
  },

  DOMAIN_REGEX:
    /^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/,

  DIR_REGEX: /^\/[a-zA-Z0-9_./~-]{1,254}$/,

  EVENTS: {
    DOMAIN_CREATE_QUEUED: "domain:create:queued",
    DOMAIN_CONFIGURING: "domain:configuring",
    DOMAIN_CREATED: "domain:created",
    DOMAIN_CREATE_FAILED: "domain:create:failed",

    DOMAIN_UPDATED: "domain:updated",
    DOMAIN_UPDATE_FAILED: "domain:update:failed",

    DOMAIN_ENABLED: "domain:enabled",
    DOMAIN_DISABLED: "domain:disabled",

    DOMAIN_REMOVING: "domain:removing",
    DOMAIN_REMOVED: "domain:removed",
    DOMAIN_REMOVE_FAILED: "domain:remove:failed",

    DOMAIN_CONFIG_TESTED: "domain:config:tested",

    DOMAIN_RETRYING: "domain:retrying",
    DOMAIN_RETRIED: "domain:retried",
    DOMAIN_RETRY_FAILED: "domain:retry:failed",

    DOMAIN_HEALTH_CHECKING: "domain:health:checking",
    DOMAIN_HEALTHY: "domain:health:healthy",
    DOMAIN_HEALTH_DEGRADED: "domain:health:degraded",
    DOMAIN_RUNTIME_DRIFTED: "domain:runtime:drifted",
    DOMAIN_HEALTH_CHECK_FAILED: "domain:health:check:failed",

    DOMAIN_REPAIRING: "domain:repairing",
    DOMAIN_REPAIRED: "domain:repaired",
    DOMAIN_REPAIR_FAILED: "domain:repair:failed",
  },
};

