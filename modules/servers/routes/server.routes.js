import { Router } from "express";

import serverController from "../controllers/server.controller.js";

import authMiddleware from "../../../middleware/auth.js";
import validate from "../../../middleware/validate.js";

import organizationMiddleware from "../../organizations/middleware/organization.middleware.js";

import permissionMiddleware from "../../rbac/middleware/permission.middleware.js";
import PERMISSIONS from "../../rbac/constants/permissions.constants.js";

import {
  createServerSchema,
  updateServerSchema,
  testConnectionSchema,
} from "../validators/server.validator.js";

const router = Router();

/*
|--------------------------------------------------------------------------
| Server Routes
|--------------------------------------------------------------------------
*/

router.post(
  "/",
  authMiddleware,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.SERVER_CREATE
  ),
  validate(createServerSchema),
  serverController.create
);

router.get(
  "/",
  authMiddleware,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.SERVER_VIEW
  ),
  serverController.getAll
);

router.get(
  "/:id",
  authMiddleware,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.SERVER_VIEW
  ),
  serverController.getById
);

router.put(
  "/:id",
  authMiddleware,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.SERVER_UPDATE
  ),
  validate(updateServerSchema),
  serverController.update
);

router.delete(
  "/:id",
  authMiddleware,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.SERVER_DELETE
  ),
  serverController.delete
);

router.post(
  "/:id/test",
  authMiddleware,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.SERVER_VIEW
  ),
  validate(testConnectionSchema),
  serverController.testConnection
);

router.patch(
  "/:id/status",
  authMiddleware,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.SERVER_UPDATE
  ),
  serverController.updateStatus
);

export default router;