import { Router } from "express";

import authRoutes from "../modules/auth/routes/auth.routes.js";

import serverRoutes from "../modules/servers/routes/server.routes.js";

import projectRoutes from "../modules/projects/routes/project.routes.js";

import deploymentRoutes from "../modules/deployments/routes/deployments.routes.js";

import pm2Routes from "../modules/pm2/routes/pm2.routes.js";

import gitRoutes from "../modules/git/routes/git.routes.js";

import filesystemRoutes from "../modules/filesystem/routes/filesystem.routes.js";

import gitCredentialsRoutes from "../modules/git-credentials/routes/git-credentials.routes.js";

import sshKeysRoutes from "../modules/ssh-keys/routes/ssh-key.routes.js";

import domainsRoutes from "../modules/domains/routes/domains.routes.js";

import dnsRoutes from "../modules/dns/routes/dns.routes.js";

import workspaceRoutes from "../modules/workspaces/routes/workspace.routes.js";
import sslRoutes from "../modules/ssl/routes/ssl.routes.js";
import rbacRoutes from "../modules/rbac/routes/rbac.routes.js";
import organizationRoutes from "../modules/organizations/routes/organization.routes.js";
const router = Router();

/*
-------------------------------------------------------
CORE ROUTES
-------------------------------------------------------
*/

router.use(
  "/auth",
  authRoutes
);

router.use(
  "/servers",
  serverRoutes
);

router.use(
  "/projects",
  projectRoutes
);

router.use(
  "/pm2",
  pm2Routes
);
router.use(
  "/rbac",
  rbacRoutes
);
router.use(
  "/git",
  gitRoutes
);

router.use(
  "/deployments",
  deploymentRoutes
);

/*
-------------------------------------------------------
GIT CREDENTIALS
-------------------------------------------------------
*/

router.use(
  "/git-credentials",
  gitCredentialsRoutes
);

/*
-------------------------------------------------------
SSH KEYS
-------------------------------------------------------
*/

router.use(
  "/ssh-keys",
  sshKeysRoutes
);

/*
-------------------------------------------------------
FILESYSTEM
-------------------------------------------------------
*/

router.use(
  "/filesystem",
  filesystemRoutes
);

/*
-------------------------------------------------------
DOMAINS
-------------------------------------------------------
*/

router.use(
  "/domains",
  domainsRoutes
);

/*
-------------------------------------------------------
DNS
-------------------------------------------------------
*/

router.use(
  "/dns",
  dnsRoutes
);


/*
-------------------------------------------------------
SSL
-------------------------------------------------------
*/

router.use(
  "/ssl",
  sslRoutes
);


/*
-------------------------------------------------------
ORGANIZATIONS
-------------------------------------------------------
*/

router.use(
  "/organizations",
  organizationRoutes
);

/*
-------------------------------------------------------
WORKSPACES
-------------------------------------------------------
*/

router.use(
  "/workspaces",
  workspaceRoutes
);
export default router;