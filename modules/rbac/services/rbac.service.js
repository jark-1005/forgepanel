import ROLES from "../constants/roles.constants.js";
import PERMISSIONS from "../constants/permissions.constants.js";

class RBACService {
  constructor() {
    this.rolePermissions = {
      [ROLES.OWNER]: new Set(
        Object.values(PERMISSIONS)
      ),

      [ROLES.ADMIN]: new Set([
        PERMISSIONS.SERVER_VIEW,
        PERMISSIONS.SERVER_CREATE,
        PERMISSIONS.SERVER_UPDATE,
        PERMISSIONS.SERVER_DELETE,

        PERMISSIONS.PROJECT_VIEW,
        PERMISSIONS.PROJECT_CREATE,
        PERMISSIONS.PROJECT_UPDATE,
        PERMISSIONS.PROJECT_DELETE,

        PERMISSIONS.DOMAIN_VIEW,
        PERMISSIONS.DOMAIN_CREATE,
        PERMISSIONS.DOMAIN_UPDATE,
        PERMISSIONS.DOMAIN_DELETE,

        PERMISSIONS.DEPLOYMENT_VIEW,
        PERMISSIONS.DEPLOYMENT_EXECUTE,
        PERMISSIONS.DEPLOYMENT_ROLLBACK,

        PERMISSIONS.DNS_VIEW,
        PERMISSIONS.DNS_MANAGE,

        PERMISSIONS.SSL_VIEW,
        PERMISSIONS.SSL_MANAGE,

        PERMISSIONS.GIT_MANAGE,

        PERMISSIONS.FILESYSTEM_VIEW,
        PERMISSIONS.FILESYSTEM_MANAGE,

        PERMISSIONS.USER_INVITE,
        PERMISSIONS.USER_REMOVE,
        PERMISSIONS.USER_ROLE,
      ]),

      [ROLES.MEMBER]: new Set([
        PERMISSIONS.SERVER_VIEW,

        PERMISSIONS.PROJECT_VIEW,

        PERMISSIONS.DEPLOYMENT_VIEW,
        PERMISSIONS.DEPLOYMENT_EXECUTE,

        PERMISSIONS.DOMAIN_VIEW,

        PERMISSIONS.DNS_VIEW,

        PERMISSIONS.SSL_VIEW,

        PERMISSIONS.FILESYSTEM_VIEW,
      ]),

      [ROLES.VIEWER]: new Set([
        PERMISSIONS.SERVER_VIEW,

        PERMISSIONS.PROJECT_VIEW,

        PERMISSIONS.DOMAIN_VIEW,

        PERMISSIONS.DEPLOYMENT_VIEW,

        PERMISSIONS.DNS_VIEW,

        PERMISSIONS.SSL_VIEW,
      ]),
    };
  }

  hasPermission(role, permission) {
    const permissions =
      this.rolePermissions[role];

    if (!permissions) {
      return false;
    }

    return permissions.has(permission);
  }

  getPermissions(role) {
    const permissions =
      this.rolePermissions[role];

    if (!permissions) {
      return [];
    }

    return [...permissions];
  }

  isOwner(role) {
    return role === ROLES.OWNER;
  }

  isAdmin(role) {
    return (
      role === ROLES.OWNER ||
      role === ROLES.ADMIN
    );
  }

  isMember(role) {
    return (
      role === ROLES.OWNER ||
      role === ROLES.ADMIN ||
      role === ROLES.MEMBER
    );
  }
}

export default new RBACService();