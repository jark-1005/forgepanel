import {
  Router,
} from "express";

import auth from "../../../middleware/auth.js";

import {
  getDomainSsl,
  getDomainSslHistory,
  issueDomainSslNow,
  renewDomainSslNow,
  revokeDomainSslNow,
  getServerSsl,
  renewAllServerSslNow,
} from "../controllers/ssl.controller.js";

const router =
  Router();

/*
-------------------------------------------------------
DOMAIN SSL
-------------------------------------------------------
*/

router.get(
  "/domain/:domainId",
  auth,
  getDomainSsl
);

router.post(
  "/domain/:domainId/issue",
  auth,
  issueDomainSslNow
);

router.post(
  "/domain/:domainId/renew",
  auth,
  renewDomainSslNow
);

router.post(
  "/domain/:domainId/revoke",
  auth,
  revokeDomainSslNow
);

/*
-------------------------------------------------------
SERVER SSL
-------------------------------------------------------
*/

router.get(
  "/server/:serverId",
  auth,
  getServerSsl
);

router.post(
  "/server/:serverId/renew-all",
  auth,
  renewAllServerSslNow
);


router.get(
  "/domain/:domainId/history",
  auth,
  getDomainSslHistory
);
export default router;