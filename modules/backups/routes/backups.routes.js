import { Router } from "express";

import auth from "../../../middleware/auth.js";

import validate from "../../../middleware/validate.js";

import backupsController from "../controllers/backups.controller.js";

import {
  createBackupSchema,
} from "../validators/backups.validator.js";

const router = Router();

/*
-------------------------------------------------------
CREATE
-------------------------------------------------------
*/

router.post(
  "/",
  auth,

organizationMiddleware.handle,

permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_VIEW
),
  validate(createBackupSchema),
  backupsController.create
);

/*
-------------------------------------------------------
GET ALL
-------------------------------------------------------
*/

router.get(
  "/",
  auth,

organizationMiddleware.handle,

permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_VIEW
),
  backupsController.getAll
);

/*
-------------------------------------------------------
PROJECT BACKUPS
-------------------------------------------------------
*/

router.get(
  "/project/:projectId",
 auth,

organizationMiddleware.handle,

permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_VIEW
),
  backupsController.getByProject
);

/*
-------------------------------------------------------
RESTORE
-------------------------------------------------------
*/

router.post(
  "/:id/restore",
 auth,

organizationMiddleware.handle,

permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_EXECUTE
),
  backupsController.restore
);

/*
-------------------------------------------------------
DOWNLOAD
-------------------------------------------------------
*/

router.get(
  "/:id/download",
 auth,

organizationMiddleware.handle,

permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_VIEW
),
  backupsController.download
);

/*
-------------------------------------------------------
DELETE
-------------------------------------------------------
*/

router.delete(
  "/:id",
 auth,

organizationMiddleware.handle,

permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_EXECUTE
),
  backupsController.delete
);

/*
-------------------------------------------------------
GET BY ID
-------------------------------------------------------
*/

router.get(
  "/:id",
 auth,

organizationMiddleware.handle,

permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_VIEW
),
  backupsController.getById
);

export default router;