// pipelines.routes.js

import { Router } from "express";

import pipelinesController from "../controllers/pipelines.controller.js";
import pipelinesValidator from "../validators/pipelines.validator.js";

import auth from "../../../middleware/auth.js";

const router = Router();

/*
|--------------------------------------------------------------------------
| Pipeline definitions
|--------------------------------------------------------------------------
*/

router.get(
  "/:serverId",
  auth,
  pipelinesValidator.validateServerId("params"),
  pipelinesController.list
);

router.post(
  "/:serverId",
  auth,
  pipelinesValidator.validateServerId("params"),
  pipelinesValidator.validatePipelinePayload,
  pipelinesController.create
);

router.get(
  "/pipeline/:pipelineId",
  auth,
  pipelinesValidator.validatePipelineId,
  pipelinesController.get
);

router.put(
  "/pipeline/:pipelineId",
  auth,
  pipelinesValidator.validatePipelineId,
  pipelinesValidator.validatePipelinePayload,
  pipelinesController.update
);

router.delete(
  "/pipeline/:pipelineId",
  auth,
  pipelinesValidator.validatePipelineId,
  pipelinesController.delete
);

/*
|--------------------------------------------------------------------------
| Runs
|--------------------------------------------------------------------------
*/

router.post(
  "/pipeline/:pipelineId/run",
  auth,
  pipelinesValidator.validatePipelineId,
  pipelinesController.run
);

router.get(
  "/pipeline/:pipelineId/runs",
  auth,
  pipelinesValidator.validatePipelineId,
  pipelinesController.listRuns
);

router.get(
  "/run/:runId",
  auth,
  pipelinesValidator.validateRunId,
  pipelinesController.getRun
);

export default router;
