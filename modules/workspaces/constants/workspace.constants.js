export const WORKSPACE_STATUS = Object.freeze({
  ACTIVE: "ACTIVE",
  ARCHIVED: "ARCHIVED",
});

export const WORKSPACE_THEMES = Object.freeze({
  SYSTEM: "system",
  LIGHT: "light",
  DARK: "dark",
});

export const WORKSPACE_RUNTIMES = Object.freeze({
  NODE: "node",
  PYTHON: "python",
  PHP: "php",
});

export const WORKSPACE_ENVIRONMENTS = Object.freeze({
  DEVELOPMENT: "development",
  STAGING: "staging",
  PRODUCTION: "production",
});

export const DEFAULT_WORKSPACE_SETTINGS = Object.freeze({
  theme: WORKSPACE_THEMES.SYSTEM,
  defaultRuntime: WORKSPACE_RUNTIMES.NODE,
  region: "global",
  environment: WORKSPACE_ENVIRONMENTS.PRODUCTION,
});

export const WORKSPACE_LIMITS = Object.freeze({
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 100,

  SLUG_MIN_LENGTH: 2,
  SLUG_MAX_LENGTH: 100,

  DESCRIPTION_MAX_LENGTH: 500,
});

export default {
  WORKSPACE_STATUS,
  WORKSPACE_THEMES,
  WORKSPACE_RUNTIMES,
  WORKSPACE_ENVIRONMENTS,
  DEFAULT_WORKSPACE_SETTINGS,
  WORKSPACE_LIMITS,
};