export const ORGANIZATION_ROLES = Object.freeze({
  OWNER: "OWNER",
  ADMIN: "ADMIN",
  MEMBER: "MEMBER",
  VIEWER: "VIEWER",
});

export const ORGANIZATION_MEMBER_STATUS = Object.freeze({
  ACTIVE: "ACTIVE",
  INVITED: "INVITED",
  REMOVED: "REMOVED",
});

export const ORGANIZATION_STATUS = Object.freeze({
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
  ARCHIVED: "ARCHIVED",
});

export const DEFAULT_ORGANIZATION_SETTINGS = Object.freeze({
  timezone: "UTC",
  locale: "en",
  theme: "system",
  notifications: true,
});

export const ORGANIZATION_LIMITS = Object.freeze({
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 100,
  SLUG_MIN_LENGTH: 2,
  SLUG_MAX_LENGTH: 100,
  MAX_MEMBERS: 1000,
});

export default {
  ORGANIZATION_ROLES,
  ORGANIZATION_MEMBER_STATUS,
  ORGANIZATION_STATUS,
  DEFAULT_ORGANIZATION_SETTINGS,
  ORGANIZATION_LIMITS,
};