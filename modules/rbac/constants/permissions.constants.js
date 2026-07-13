export const PERMISSIONS = Object.freeze({
  /*
  -------------------------------------------------------
  SERVERS
  -------------------------------------------------------
  */
  SERVER_VIEW: "server:view",
  SERVER_CREATE: "server:create",
  SERVER_UPDATE: "server:update",
  SERVER_DELETE: "server:delete",

  /*
  -------------------------------------------------------
  PROJECTS
  -------------------------------------------------------
  */
  PROJECT_VIEW: "project:view",
  PROJECT_CREATE: "project:create",
  PROJECT_UPDATE: "project:update",
  PROJECT_DELETE: "project:delete",

  /*
  -------------------------------------------------------
  DEPLOYMENTS
  -------------------------------------------------------
  */
  DEPLOYMENT_VIEW: "deployment:view",
  DEPLOYMENT_EXECUTE: "deployment:execute",
  DEPLOYMENT_ROLLBACK: "deployment:rollback",

  /*
  -------------------------------------------------------
  DOMAINS
  -------------------------------------------------------
  */
  DOMAIN_VIEW: "domain:view",
  DOMAIN_CREATE: "domain:create",
  DOMAIN_UPDATE: "domain:update",
  DOMAIN_DELETE: "domain:delete",

  /*
  -------------------------------------------------------
  DNS
  -------------------------------------------------------
  */
  DNS_VIEW: "dns:view",
  DNS_MANAGE: "dns:manage",

  /*
  -------------------------------------------------------
  SSL
  -------------------------------------------------------
  */
  SSL_VIEW: "ssl:view",
  SSL_MANAGE: "ssl:manage",

  /*
  -------------------------------------------------------
  GIT
  -------------------------------------------------------
  */
  GIT_MANAGE: "git:manage",

  /*
  -------------------------------------------------------
  FILESYSTEM
  -------------------------------------------------------
  */
  FILESYSTEM_VIEW: "filesystem:view",
  FILESYSTEM_MANAGE: "filesystem:manage",

  /*
  -------------------------------------------------------
  USERS
  -------------------------------------------------------
  */
  USER_INVITE: "user:invite",
  USER_REMOVE: "user:remove",
  USER_ROLE: "user:role",

  /*
  -------------------------------------------------------
  BILLING
  -------------------------------------------------------
  */
  BILLING_VIEW: "billing:view",
  BILLING_MANAGE: "billing:manage",
});

export default PERMISSIONS;