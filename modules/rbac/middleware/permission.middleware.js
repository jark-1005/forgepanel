import AppError from "../../../utils/AppError.js";
import rbacService from "../services/rbac.service.js";

class PermissionMiddleware {
  require(permission) {
    return (req, res, next) => {
      try {
        const membership =
          req.organizationMember;

        if (!membership) {
          throw new AppError(
            "Organization membership not found.",
            403
          );
        }

        const role =
          membership.role;

        const allowed =
          rbacService.hasPermission(
            role,
            permission
          );

        if (!allowed) {
          throw new AppError(
            "You do not have permission to perform this action.",
            403
          );
        }

        next();
      } catch (error) {
        next(error);
      }
    };
  }
}

export default new PermissionMiddleware();