import {
  Router,
} from "express";

import gitCredentialController from "../controllers/git-credentials.controller.js";

import auth from "../../../middleware/auth.js";

import validate from "../../../middleware/validate.js";

import {
  credentialParamsSchema,
  providerParamsSchema,
  listGitCredentialSchema,
  createGitCredentialSchema,
  updateGitCredentialSchema,
  setDefaultGitCredentialSchema,
} from "../validators/git-credentials.validator.js";

const router =
  Router();

router.post(
  "/",
  auth,
  validate(
    createGitCredentialSchema
  ),
  gitCredentialController.create
);

router.get(
  "/",
  auth,
  validate(
    listGitCredentialSchema
  ),
  gitCredentialController.getAll
);

router.get(
  "/provider/:provider",
  auth,
  validate(
    providerParamsSchema
  ),
  gitCredentialController.getByProvider
);

router.get(
  "/:id",
  auth,
  validate(
    credentialParamsSchema
  ),
  gitCredentialController.getById
);

router.put(
  "/:id",
  auth,
  validate(
    updateGitCredentialSchema
  ),
  gitCredentialController.update
);

router.patch(
  "/:id/default",
  auth,
  validate(
    setDefaultGitCredentialSchema
  ),
  gitCredentialController.setDefault
);

router.delete(
  "/:id",
  auth,
  validate(
    credentialParamsSchema
  ),
  gitCredentialController.delete
);

export default router;