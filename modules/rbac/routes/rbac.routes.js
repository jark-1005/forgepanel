import { Router } from "express";

import auth from "../../../middleware/auth.js";

import organizationMiddleware from "../../organizations/middleware/organization.middleware.js";

import rbacController from "../controllers/rbac.controller.js";

const router = Router();

router.get(
  "/me",
  auth,
  organizationMiddleware.handle,
  rbacController.myRole
);

router.get(
  "/permissions",
  auth,
  organizationMiddleware.handle,
  rbacController.myPermissions
);

export default router;