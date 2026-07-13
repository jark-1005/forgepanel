import { Router } from "express";

import deploymentController from "../controllers/deployments.controller.js";

import auth from "../../../middleware/auth.js";
import validate from "../../../middleware/validate.js";

import {
  createDeploymentSchema,
} from "../validators/deployments.validator.js";

const router = Router();

/*
-------------------------------------------------------
CREATE DEPLOYMENT
-------------------------------------------------------
*/

router.post(
  "/",
  auth,
  validate(createDeploymentSchema),
  deploymentController.create
);


router.post(
  "/:id/rollback",
  auth,
  deploymentController.rollback
);
router.post(
  "/:id/cancel",
  auth,
  deploymentController.cancel
);
/*
-------------------------------------------------------
GET ALL DEPLOYMENTS
-------------------------------------------------------
*/

router.get(
  "/",
  auth,
  deploymentController.getAll
);

/*
-------------------------------------------------------
PROJECT DEPLOYMENTS
-------------------------------------------------------
*/

router.get(
  "/project/:projectId",
  auth,
  deploymentController.getByProject
);

/*
-------------------------------------------------------
SERVER DEPLOYMENTS
-------------------------------------------------------
*/

router.get(
  "/server/:serverId",
  auth,
  deploymentController.getByServer
);

/*
-------------------------------------------------------
UPDATE DEPLOYMENT STATUS
-------------------------------------------------------
*/

router.patch(
  "/:id/status",
  auth,
  deploymentController.updateStatus
);

/*
-------------------------------------------------------
DELETE DEPLOYMENT
-------------------------------------------------------
*/

router.delete(
  "/:id",
  auth,
  deploymentController.delete
);

/*
-------------------------------------------------------
GET DEPLOYMENT
-------------------------------------------------------
*/

router.get(
  "/:id",
  auth,
  deploymentController.getById
);

export default router;