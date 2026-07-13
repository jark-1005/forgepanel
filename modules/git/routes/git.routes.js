import {
  Router,
} from "express";

import gitController from "../controllers/git.controller.js";

import auth from "../../../middleware/auth.js";

import validate from "../../../middleware/validate.js";

import {
  serverParamsSchema,
  projectParamsSchema,
  cloneSchema,
  projectActionSchema,
  checkoutSchema,
  checkoutCommitSchema,
  historySchema,
} from "../validators/git.validator.js";

const router =
  Router();

/*
-------------------------------------------------------
GIT INSTALLATION
-------------------------------------------------------
*/

router.get(
  "/:serverId/installation",
  auth,
  validate(
    serverParamsSchema
  ),
  gitController.checkInstallation
);

/*
-------------------------------------------------------
CLONE REPOSITORY
-------------------------------------------------------
*/

router.post(
  "/clone",
  auth,
  validate(
    cloneSchema
  ),
  gitController.clone
);

/*
-------------------------------------------------------
PULL
-------------------------------------------------------
*/

router.post(
  "/pull",
  auth,
  validate(
    projectActionSchema
  ),
  gitController.pull
);

/*
-------------------------------------------------------
FETCH
-------------------------------------------------------
*/

router.post(
  "/fetch",
  auth,
  validate(
    projectActionSchema
  ),
  gitController.fetch
);

/*
-------------------------------------------------------
CHECKOUT BRANCH
-------------------------------------------------------
*/

router.post(
  "/checkout",
  auth,
  validate(
    checkoutSchema
  ),
  gitController.checkout
);

/*
-------------------------------------------------------
CHECKOUT COMMIT
-------------------------------------------------------
*/

router.post(
  "/checkout-commit",
  auth,
  validate(
    checkoutCommitSchema
  ),
  gitController.checkoutCommit
);

/*
-------------------------------------------------------
STATUS
-------------------------------------------------------
*/

router.get(
  "/:serverId/:projectId/status",
  auth,
  validate(
    projectParamsSchema
  ),
  gitController.status
);

/*
-------------------------------------------------------
BRANCHES
-------------------------------------------------------
*/

router.get(
  "/:serverId/:projectId/branches",
  auth,
  validate(
    projectParamsSchema
  ),
  gitController.branches
);

/*
-------------------------------------------------------
CURRENT BRANCH
-------------------------------------------------------
*/

router.get(
  "/:serverId/:projectId/current",
  auth,
  validate(
    projectParamsSchema
  ),
  gitController.currentBranch
);

/*
-------------------------------------------------------
CURRENT COMMIT
-------------------------------------------------------
*/

router.get(
  "/:serverId/:projectId/current-commit",
  auth,
  validate(
    projectParamsSchema
  ),
  gitController.currentCommit
);

/*
-------------------------------------------------------
HISTORY
-------------------------------------------------------
*/

router.get(
  "/:serverId/:projectId/history",
  auth,
  validate(
    historySchema
  ),
  gitController.history
);

/*
-------------------------------------------------------
REMOTE
-------------------------------------------------------
*/

router.get(
  "/:serverId/:projectId/remote",
  auth,
  validate(
    projectParamsSchema
  ),
  gitController.remote
);

export default router;