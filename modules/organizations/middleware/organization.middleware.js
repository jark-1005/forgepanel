import Organization from "../../../models/Organization.js";
import AppError from "../../../utils/AppError.js";

class OrganizationMiddleware {
  async handle(req, res, next) {
    try {
      const { organizationId, _id } = req.user;

      if (!organizationId) {
        throw new AppError(
          "No active organization selected.",
          400
        );
      }

      const organization =
        await Organization.findById(
          organizationId
        );

      if (!organization) {
        throw new AppError(
          "Organization not found.",
          404
        );
      }

      const member =
        organization.members.find(
          (member) =>
            member.user.toString() ===
              _id.toString() &&
            member.status === "ACTIVE"
        );

      if (!member) {
        throw new AppError(
          "You are not a member of this organization.",
          403
        );
      }

      req.organization = organization;

      req.organizationMember = member;

      next();
    } catch (error) {
      next(error);
    }
  }
}

export default new OrganizationMiddleware();