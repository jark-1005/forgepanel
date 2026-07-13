import { Router } from "express";

import authController from "../controllers/auth.controller.js";
import auth from "../../../middleware/auth.js";

const router = Router();

/*
|--------------------------------------------------------------------------
| Initial Setup
|--------------------------------------------------------------------------
*/

router.post("/setup", authController.setup);
router.get(
  "/context",

  auth,

  authController.getContext
);

router.patch(
  "/context",

  auth,

  authController.switchContext
);
router.get("/setup/status", authController.setupStatus);

/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
*/

router.post("/login", authController.login);

router.post("/logout", auth, authController.logout);

router.post("/refresh", authController.refresh);

router.get("/me", auth, authController.me);

/*
|--------------------------------------------------------------------------
| User Management
|--------------------------------------------------------------------------
*/

router.post(
  "/users",
  auth,
  authController.createUser
);

export default router;