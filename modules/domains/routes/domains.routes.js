import {
  Router,
} from "express";

import domainsController from "../controllers/domains.controller.js";

import domainsValidator from "../validators/domains.validator.js";

import auth from "../../../middleware/auth.js";

const router =
  Router();

/*
-------------------------------------------------------
SERVER DOMAINS
-------------------------------------------------------
*/

router.get(
  "/:serverId",
  auth,
  domainsValidator.validateServerId(
    "params"
  ),
  domainsController.list
);

router.post(
  "/:serverId",
  auth,
  domainsValidator.validateServerId(
    "params"
  ),
  domainsValidator.validateCreateDomain,
  domainsController.create
);

/*
-------------------------------------------------------
SINGLE DOMAIN
-------------------------------------------------------
*/

router.get(
  "/domain/:domainId",
  auth,
  domainsValidator.validateDomainId,
  domainsController.get
);

router.put(
  "/domain/:domainId",
  auth,
  domainsValidator.validateDomainId,
  domainsValidator.validateUpdateDomain,
  domainsController.update
);

router.delete(
  "/domain/:domainId",
  auth,
  domainsValidator.validateDomainId,
  domainsController.remove
);

/*
-------------------------------------------------------
DOMAIN STATE
-------------------------------------------------------
*/

router.post(
  "/domain/:domainId/enable",
  auth,
  domainsValidator.validateDomainId,
  domainsController.enable
);

router.post(
  "/domain/:domainId/disable",
  auth,
  domainsValidator.validateDomainId,
  domainsController.disable
);

/*
-------------------------------------------------------
NGINX RUNTIME
-------------------------------------------------------
*/

router.get(
  "/domain/:domainId/config",
  auth,
  domainsValidator.validateDomainId,
  domainsController.readConfig
);

router.post(
  "/domain/:domainId/test",
  auth,
  domainsValidator.validateDomainId,
  domainsController.testConfig
);

router.get(
  "/domain/:domainId/runtime",
  auth,
  domainsValidator.validateDomainId,
  domainsController.runtimeStatus
);


router.post(
  "/domain/:domainId/health/check",
  auth,
  domainsValidator.validateDomainId,
  domainsController.checkHealth
);
router.get(
  "/domain/:domainId/activity",
  auth,
  domainsValidator.validateDomainId,
  domainsValidator.validateActivityQuery,
  domainsController.activity
);
router.post(
  "/domain/:domainId/runtime/repair",
  auth,
  domainsValidator.validateDomainId,
  domainsController.repairRuntime
);

/*
-------------------------------------------------------
DOMAIN TRAFFIC METRICS
-------------------------------------------------------
*/

router.get(
  "/domain/:domainId/metrics",
  auth,
  domainsValidator.validateDomainId,
  domainsValidator.validateMetricsQuery,
  domainsController.metrics
);

router.get(
  "/domain/:domainId/metrics/timeline",
  auth,
  domainsValidator.validateDomainId,
  domainsValidator.validateMetricsQuery,
  domainsController.metricsTimeline
);

router.get(
  "/domain/:domainId/metrics/status",
  auth,
  domainsValidator.validateDomainId,
  domainsValidator.validateMetricsQuery,
  domainsController.metricsStatus
);

router.get(
  "/domain/:domainId/metrics/paths",
  auth,
  domainsValidator.validateDomainId,
  domainsValidator.validateMetricsPathsQuery,
  domainsController.metricsPaths
);
/*
-------------------------------------------------------
DOMAIN LOGS
-------------------------------------------------------
*/

router.get(
  "/domain/:domainId/logs/tail",
  auth,
  domainsValidator.validateDomainId,
  domainsValidator.validateLogsTailQuery,
  domainsController.logsTail
);

router.get(
  "/domain/:domainId/logs/summary",
  auth,
  domainsValidator.validateDomainId,
  domainsValidator.validateLogsSummaryQuery,
  domainsController.logsSummary
);

router.get(
  "/domain/:domainId/logs",
  auth,
  domainsValidator.validateDomainId,
  domainsValidator.validateLogsQuery,
  domainsController.logs
);
router.post(
  "/domain/:domainId/retry",
  auth,
  domainsValidator.validateDomainId,
  domainsController.retry
);

export default router;