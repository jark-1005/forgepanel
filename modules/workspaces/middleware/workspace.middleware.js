import mongoose from "mongoose";

import workspaceService from "../services/workspace.service.js";

class WorkspaceMiddleware {
  async load(req, res, next) {
    try {
      const workspaceId =
        req.params.workspaceId ||
        req.headers["x-workspace-id"];

      if (!workspaceId) {
        return res.status(400).json({
          success: false,
          message: "Workspace ID is required.",
        });
      }

      if (
        !mongoose.Types.ObjectId.isValid(
          workspaceId
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid workspace ID.",
        });
      }

      const workspace =
        await workspaceService.getWorkspace(
          workspaceId
        );

      req.workspace = workspace;

      next();
    } catch (error) {
      next(error);
    }
  }

  async requireActive(req, res, next) {
    try {
      if (
        req.workspace.status !==
        "ACTIVE"
      ) {
        return res.status(403).json({
          success: false,
          message:
            "Workspace is archived.",
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  }

  async requireOrganization(req, res, next) {
    try {
      if (
        req.organization &&
        String(
          req.workspace.organization._id ||
            req.workspace.organization
        ) !==
          String(req.organization._id)
      ) {
        return res.status(403).json({
          success: false,
          message:
            "Workspace does not belong to the active organization.",
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  }
}

export default new WorkspaceMiddleware();