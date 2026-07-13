import {
  Router,
} from "express";

import webhookController from "../controllers/webhooks.controller.js";

import validate from "../../../middleware/validate.js";

import {
  webhookParamsSchema,
} from "../validators/webhooks.validator.js";

const router =
  Router();

/*
-------------------------------------------------------
REPOSITORY WEBHOOK
-------------------------------------------------------
*/

router.post(
  "/:projectId",
  validate(
    webhookParamsSchema
  ),
  webhookController.handle
);

export default router;