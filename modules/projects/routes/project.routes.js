import { Router } from "express";

import projectController from "../controllers/project.controller.js";

import auth from "../../../middleware/auth.js";
import validate from "../../../middleware/validate.js";

import organizationMiddleware from "../../organizations/middleware/organization.middleware.js";
import permissionMiddleware from "../../rbac/middleware/permission.middleware.js";
import PERMISSIONS from "../../rbac/constants/permissions.constants.js";

import {
  createProjectSchema,
  updateProjectSchema,
  projectRuntimeParamsSchema,
  projectRuntimeLogsSchema,
  projectHealthParamsSchema,
  projectHealthHistoryQuerySchema,
  projectFilesSchema,
  projectFileContentSchema,
  projectFileContentUpdateSchema,
  projectFileCreateSchema,
  projectDirectoryCreateSchema,
  projectFileDeleteSchema,
  projectFileMoveSchema,
  projectEnvironmentSchema,
  projectEnvironmentUpsertSchema,
  projectEnvironmentDeleteSchema,
  projectDeploymentGitSchema,
} from "../validators/project.validator.js";

const router = Router();

/*
|--------------------------------------------------------------------------
| PROJECT COLLECTION
|--------------------------------------------------------------------------
*/

router.post(
  "/",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_CREATE
  ),
  validate(createProjectSchema),
  projectController.create
);

router.get(
  "/",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_VIEW
  ),
  projectController.getAll
);

/*
|--------------------------------------------------------------------------
| PROJECT SERVER LOOKUP
|--------------------------------------------------------------------------
*/

router.get(
  "/server/:serverId",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_VIEW
  ),
  projectController.getByServer
);

/*
|--------------------------------------------------------------------------
| PROJECT RUNTIME
|--------------------------------------------------------------------------
*/

router.get(
  "/:projectId/runtime",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_VIEW
  ),
  validate(projectRuntimeParamsSchema),
  projectController.getRuntime
);

router.get(
  "/:projectId/runtime/logs",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_VIEW
  ),
  validate(projectRuntimeLogsSchema),
  projectController.getRuntimeLogs
);

router.post(
  "/:projectId/runtime/start",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_EXECUTE
  ),
  validate(projectRuntimeParamsSchema),
  projectController.startRuntime
);

router.post(
  "/:projectId/runtime/stop",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_EXECUTE
  ),
  validate(projectRuntimeParamsSchema),
  projectController.stopRuntime
);

router.post(
  "/:projectId/runtime/restart",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_EXECUTE
  ),
  validate(projectRuntimeParamsSchema),
  projectController.restartRuntime
);

router.post(
  "/:projectId/runtime/reload",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_EXECUTE
  ),
  validate(projectRuntimeParamsSchema),
  projectController.reloadRuntime
);

/*
|--------------------------------------------------------------------------
| PROJECT HEALTH
|--------------------------------------------------------------------------
*/

router.get(
  "/:projectId/health/history",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_VIEW
  ),
  validate(projectHealthHistoryQuerySchema),
  projectController.getHealthHistory
);

router.get(
  "/:projectId/health/summary",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_VIEW
  ),
  validate(projectHealthParamsSchema),
  projectController.getHealthSummary
);

router.get(
  "/:projectId/health",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_VIEW
  ),
  validate(projectHealthParamsSchema),
  projectController.getHealth
);

/*
|--------------------------------------------------------------------------
| PROJECT FILE MANAGER
|--------------------------------------------------------------------------
*/

router.get(
  "/:projectId/files/content",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.FILESYSTEM_VIEW
  ),
  validate(projectFileContentSchema),
  projectController.getProjectFileContent
);

router.put(
  "/:projectId/files/content",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.FILESYSTEM_MANAGE
  ),
  validate(projectFileContentUpdateSchema),
  projectController.updateProjectFileContent
);

router.patch(
  "/:projectId/files/move",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.FILESYSTEM_MANAGE
  ),
  validate(projectFileMoveSchema),
  projectController.moveProjectFile
);

router.post(
  "/:projectId/files/directory",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.FILESYSTEM_MANAGE
  ),
  validate(projectDirectoryCreateSchema),
  projectController.createProjectDirectory
);

router.post(
  "/:projectId/files",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.FILESYSTEM_MANAGE
  ),
  validate(projectFileCreateSchema),
  projectController.createProjectFile
);

router.delete(
  "/:projectId/files",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.FILESYSTEM_MANAGE
  ),
  validate(projectFileDeleteSchema),
  projectController.deleteProjectFile
);

router.get(
  "/:projectId/files",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.FILESYSTEM_VIEW
  ),
  validate(projectFilesSchema),
  projectController.getProjectFiles
);

/*
|--------------------------------------------------------------------------
| PROJECT ENVIRONMENT
|--------------------------------------------------------------------------
*/

router.get(
  "/:projectId/environment",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_VIEW
  ),
  validate(projectEnvironmentSchema),
  projectController.getProjectEnvironment
);

router.put(
  "/:projectId/environment",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_UPDATE
  ),
  validate(projectEnvironmentUpsertSchema),
  projectController.upsertProjectEnvironmentVariable
);

router.delete(
  "/:projectId/environment",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_UPDATE
  ),
  validate(projectEnvironmentDeleteSchema),
  projectController.deleteProjectEnvironmentVariable
);

/*
|--------------------------------------------------------------------------
| PROJECT DEPLOYMENT (INSPECTION)
|--------------------------------------------------------------------------
*/

router.get(
  "/:projectId/deployment/strategy",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_VIEW
  ),
  validate(projectDeploymentGitSchema),
  projectController.getProjectDeploymentStrategy
);

router.get(
  "/:projectId/deployment/git",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_VIEW
  ),
  validate(projectDeploymentGitSchema),
  projectController.getProjectGitInspection
);

router.get(
  "/:projectId/deployment/updates",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_VIEW
  ),
  validate(projectDeploymentGitSchema),
  projectController.getProjectDeploymentUpdates
);

router.get(
  "/:projectId/deployment/preflight",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_VIEW
  ),
  validate(projectDeploymentGitSchema),
  projectController.getProjectDeploymentPreflight
);
/*
|--------------------------------------------------------------------------
| EXECUTE PROJECT DEPLOYMENT
|--------------------------------------------------------------------------
*/

router.post(
  "/:projectId/deployments",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_EXECUTE
  ),
  projectController.executeProjectDeployment
);

router.post(
  "/:projectId/deployment/source-update",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_EXECUTE
  ),
  validate(projectDeploymentGitSchema),
  projectController.updateProjectDeploymentSource
);

router.post(
  "/:projectId/deployment/dependencies",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_EXECUTE
  ),
  validate(projectDeploymentGitSchema),
  projectController.installProjectDependencies
);

router.post(
  "/:projectId/deployment/build",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_EXECUTE
  ),
  validate(projectDeploymentGitSchema),
  projectController.executeProjectDeploymentBuild
);

/*
|--------------------------------------------------------------------------
| PROJECT RESOURCE
|--------------------------------------------------------------------------
*/

router.get(
  "/:id",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_VIEW
  ),
  projectController.getById
);

router.put(
  "/:id",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_UPDATE
  ),
  validate(updateProjectSchema),
  projectController.update
);

router.delete(
  "/:id",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_DELETE
  ),
  projectController.delete
);

router.patch(
  "/:id/status",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.PROJECT_UPDATE
  ),
  projectController.updateStatus
);

router.post(
  "/:id/deployment",
  auth,
  organizationMiddleware.handle,
  permissionMiddleware.require(
    PERMISSIONS.DEPLOYMENT_EXECUTE
  ),
  projectController.markDeployment
);

export default router;
