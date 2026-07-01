import { Router } from "express";

import serverController from "../controllers/server.controller.js";

import authMiddleware from "../../../middleware/auth.js";

const router = Router();

/*
|--------------------------------------------------------------------------
| Server Routes
|--------------------------------------------------------------------------
*/

router.post(
  "/",
  authMiddleware,
  serverController.create
);

router.get(
  "/",
  authMiddleware,
  serverController.getAll
);

router.get(
  "/:id",
  authMiddleware,
  serverController.getById
);

router.put(
  "/:id",
  authMiddleware,
  serverController.update
);

router.delete(
  "/:id",
  authMiddleware,
  serverController.delete
);

router.post(
  "/:id/test",
  authMiddleware,
  serverController.testConnection
);

router.patch(
  "/:id/status",
  authMiddleware,
  serverController.updateStatus
);

export default router;