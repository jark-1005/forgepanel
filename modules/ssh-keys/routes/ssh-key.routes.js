import { Router } from "express";

import sshKeyController from "../controllers/ssh-key.controller.js";

import auth from "../../../middleware/auth.js";
import validate from "../../../middleware/validate.js";

import {
  createSSHKeySchema,
  updateSSHKeySchema,
} from "../validators/ssh-key.validator.js";

const router = Router();

/*
|--------------------------------------------------------------------------
| SSH Key Routes
|--------------------------------------------------------------------------
*/

router.post(
  "/",
  auth,
  validate(createSSHKeySchema),
  sshKeyController.create
);

router.get(
  "/",
  auth,
  sshKeyController.getAll
);

router.get(
  "/:id",
  auth,
  sshKeyController.getById
);

router.put(
  "/:id",
  auth,
  validate(updateSSHKeySchema),
  sshKeyController.update
);

router.delete(
  "/:id",
  auth,
  sshKeyController.delete
);

export default router;