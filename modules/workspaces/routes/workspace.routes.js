import { Router } from "express";

import workspaceController from "../controllers/workspace.controller.js";

import createWorkspaceValidator from "../validators/create-workspace.validator.js";
import updateWorkspaceValidator from "../validators/update-workspace.validator.js";

import workspaceMiddleware from "../middleware/workspace.middleware.js";
import organizationMiddleware from "../../organizations/middleware/organization.middleware.js";

import authMiddleware from "../../auth/middleware/auth.middleware.js";

import validateRequest from "../../../middlewares/validate-request.middleware.js";

const router = Router();

/*
-------------------------------------------------------
Organization Workspaces
-------------------------------------------------------
*/

router.get(
  "/organizations/:organizationId/workspaces",

  authMiddleware,

  organizationMiddleware.load,
  organizationMiddleware.requireMember,

  workspaceController.list
);

router.post(
  "/organizations/:organizationId/workspaces",

  authMiddleware,

  organizationMiddleware.load,
  organizationMiddleware.requireOwner,

  createWorkspaceValidator,
  validateRequest,

  workspaceController.create
);

/*
-------------------------------------------------------
Workspace
-------------------------------------------------------
*/

router.get(
  "/:workspaceId",

  authMiddleware,

  workspaceMiddleware.load,

  workspaceMiddleware.requireActive,

  workspaceController.get
);

router.patch(
  "/:workspaceId",

  authMiddleware,

  workspaceMiddleware.load,

  workspaceMiddleware.requireActive,

  updateWorkspaceValidator,
  validateRequest,

  workspaceController.update
);

router.delete(
  "/:workspaceId",

  authMiddleware,

  workspaceMiddleware.load,

  workspaceController.delete
);

export default router;