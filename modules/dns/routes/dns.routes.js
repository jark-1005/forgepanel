import { Router } from "express";

import authMiddleware from "../../../middleware/auth.js";

import {
  getDomainDns,
  checkDomainDnsNow,
  getServerDns,
  checkAllServerDnsNow,
} from "../controllers/dns.controller.js";

const router = Router();

/*
-------------------------------------------------------
AUTHENTICATION
-------------------------------------------------------
*/

router.use(
  authMiddleware
);

/*
-------------------------------------------------------
DOMAIN DNS
-------------------------------------------------------
*/

router.get(
  "/domain/:domainId",
  getDomainDns
);

router.post(
  "/domain/:domainId/check",
  checkDomainDnsNow
);

/*
-------------------------------------------------------
SERVER DNS
-------------------------------------------------------
*/

router.get(
  "/server/:serverId",
  getServerDns
);

router.post(
  "/server/:serverId/check-all",
  checkAllServerDnsNow
);

export default router;