import { Router } from "express";

import monitoringController from "../controllers/monitoring.controller.js";
import auth from "../../../middleware/auth.js";

const router = Router();

router.get(
  "/:serverId/live",
  auth,
  monitoringController.collect
);

router.post(
  "/:serverId/snapshot",
  auth,
  monitoringController.snapshot
);

router.get(
  "/:serverId/latest",
  auth,
  monitoringController.latest
);

router.get(
  "/:serverId/history",
  auth,
  monitoringController.history
);

export default router;