import { Router } from "express";

import auth from "../../../middleware/auth.js";

import organizationMiddleware from "../middleware/organization.middleware.js";

import organizationController from "../controllers/organization.controller.js";

const router = Router();

router.get(
  "/",
  auth,
  organizationController.getAll
);

router.post(
  "/",
  auth,
  organizationController.create
);

router.get(
  "/:id",
  auth,
  organizationMiddleware.handle,
  organizationController.getById
);

router.patch(
  "/:id",
  auth,
  organizationMiddleware.handle,
  organizationController.update
);

router.delete(
  "/:id",
  auth,
  organizationMiddleware.handle,
  organizationController.delete
);

export default router;