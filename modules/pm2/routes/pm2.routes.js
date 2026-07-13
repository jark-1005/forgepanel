import { Router } from "express";

import pm2Controller from "../controllers/pm2.controller.js";

import auth from "../../../middleware/auth.js";

const router = Router();

/*
|--------------------------------------------------------------------------
| PM2 Applications
|--------------------------------------------------------------------------
*/

router.get(
  "/:serverId",
  auth,
  pm2Controller.list
);

router.get(
  "/:serverId/:appName",
  auth,
  pm2Controller.describe
);

router.get(
  "/:serverId/:appName/logs",
  auth,
  pm2Controller.logs
);

/*
|--------------------------------------------------------------------------
| Actions
|--------------------------------------------------------------------------
*/

router.post(
  "/start",
  auth,
  pm2Controller.start
);

router.post(
  "/restart",
  auth,
  pm2Controller.restart
);

router.post(
  "/reload",
  auth,
  pm2Controller.reload
);

router.post(
  "/stop",
  auth,
  pm2Controller.stop
);

router.post(
  "/save",
  auth,
  pm2Controller.save
);

router.delete(
  "/delete",
  auth,
  pm2Controller.delete
);

router.post(
  "/flush",
  auth,
  pm2Controller.flushLogs
);

export default router;