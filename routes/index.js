import { Router } from "express";

import authRoutes from "../modules/auth/routes/auth.routes.js";
import serverRoutes from "../modules/servers/routes/server.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/servers", serverRoutes);

export default router;