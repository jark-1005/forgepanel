import organizationService from "../services/organization.service.js";

class OrganizationController {
  async list(req, res, next) {
    try {
      const organizations =
        await organizationService.listOrganizations(
          req.user.id
        );

      return res.status(200).json({
        success: true,
        data: organizations,
      });
    } catch (error) {
      next(error);
    }
  }

  async get(req, res, next) {
    try {
      const organization =
        await organizationService.getOrganization(
          req.params.id
        );

      return res.status(200).json({
        success: true,
        data: organization,
      });
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const organization =
        await organizationService.createOrganization(
          req.user.id,
          req.body
        );

      return res.status(201).json({
        success: true,
        message: "Organization created successfully.",
        data: organization,
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const organization =
        await organizationService.updateOrganization(
          req.params.id,
          req.body
        );

      return res.status(200).json({
        success: true,
        message: "Organization updated successfully.",
        data: organization,
      });
    } catch (error) {
      next(error);
    }
  }

  async delete(req, res, next) {
    try {
      await organizationService.deleteOrganization(
        req.params.id
      );

      return res.status(200).json({
        success: true,
        message: "Organization deleted successfully.",
      });
    } catch (error) {
      next(error);
    }
  }

  async addMember(req, res, next) {
    try {
      const organization =
        await organizationService.addMember(
          req.params.id,
          req.body.userId,
          req.body.role
        );

      return res.status(200).json({
        success: true,
        message: "Member added successfully.",
        data: organization,
      });
    } catch (error) {
      next(error);
    }
  }

  async removeMember(req, res, next) {
    try {
      const organization =
        await organizationService.removeMember(
          req.params.id,
          req.params.userId
        );

      return res.status(200).json({
        success: true,
        message: "Member removed successfully.",
        data: organization,
      });
    } catch (error) {
      next(error);
    }
  }

  async changeMemberRole(req, res, next) {
    try {
      const organization =
        await organizationService.changeMemberRole(
          req.params.id,
          req.params.userId,
          req.body.role
        );

      return res.status(200).json({
        success: true,
        message: "Member role updated successfully.",
        data: organization,
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new OrganizationController();