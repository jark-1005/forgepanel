import { successResponse } from "../../../utils/response.js";
import rbacService from "../services/rbac.service.js";

class RBACController {
  async myPermissions(req, res, next) {
    try {
      const member =
        req.organizationMember;

      const permissions =
        rbacService.getPermissions(
          member.role
        );

      return successResponse(
        res,
        {
          role: member.role,
          permissions,
        }
      );
    } catch (error) {
      next(error);
    }
  }

  async myRole(req, res, next) {
    try {
      return successResponse(
        res,
        {
          role:
            req.organizationMember.role,
        }
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new RBACController();