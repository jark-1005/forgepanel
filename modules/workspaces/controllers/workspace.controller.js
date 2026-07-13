import workspaceService from "../services/workspace.service.js";

class WorkspaceController {
  async list(req, res, next) {
    try {
      const workspaces =
        await workspaceService.listWorkspaces(
          req.params.organizationId
        );

      return res.status(200).json({
        success: true,
        data: workspaces,
      });
    } catch (error) {
      next(error);
    }
  }

  async get(req, res, next) {
    try {
      const workspace =
        await workspaceService.getWorkspace(
          req.params.workspaceId
        );

      return res.status(200).json({
        success: true,
        data: workspace,
      });
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const workspace =
        await workspaceService.createWorkspace(
          req.params.organizationId,
          req.body
        );

      return res.status(201).json({
        success: true,
        message:
          "Workspace created successfully.",
        data: workspace,
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const workspace =
        await workspaceService.updateWorkspace(
          req.params.workspaceId,
          req.body
        );

      return res.status(200).json({
        success: true,
        message:
          "Workspace updated successfully.",
        data: workspace,
      });
    } catch (error) {
      next(error);
    }
  }

  async delete(req, res, next) {
    try {
      await workspaceService.deleteWorkspace(
        req.params.workspaceId
      );

      return res.status(200).json({
        success: true,
        message:
          "Workspace archived successfully.",
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new WorkspaceController();