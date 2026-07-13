import projectService from "../services/project.service.js";

import {
  successResponse,
} from "../../../utils/response.js";

import projectRuntimeService from "../services/project-runtime.service.js";

import projectRuntimeLogService from "../services/project-runtime-log.service.js";

import projectHealthService from "../services/project-health.service.js";

import { projectFileService } from "../services/project-file.service.js";

import { projectFileContentService } from "../services/project-file-content.service.js";

import projectHealthRepository from "../repositories/project-health.repository.js";

import parseProjectHealthSummary from "../parsers/project-health-summary.parser.js";
import projectEnvService from "../services/project-env.service.js";
import projectDeploymentService from "../services/project-deployment.service.js";
class ProjectController {
  /**
   * POST /projects
   */
async create(req, res, next) {
  try {
    const project =
      await projectService.create(
        req.body,
        req.user
      );

    return successResponse(
      res,
      project,
      "Project created successfully",
      201
    );
  } catch (error) {
    next(error);
  }
}

  /**
   * GET /projects
   */
async getAll(req, res, next) {
  try {
    const projects =
      await projectService.getAll(
        req.user
      );

    return successResponse(
      res,
      projects
    );
  } catch (error) {
    next(error);
  }
}
  /**
   * GET /projects/:id
   */
async getById(req, res, next) {
  try {
    const project =
      await projectService.getById(
        req.params.id,
        req.user
      );

    return successResponse(
      res,
      project
    );
  } catch (error) {
    next(error);
  }
}

  /**
   * GET /projects/server/:serverId
   */
async getByServer(req, res, next) {
  try {
    const projects =
      await projectService.getByServer(
        req.params.serverId,
        req.user
      );

    return successResponse(
      res,
      projects
    );
  } catch (error) {
    next(error);
  }
}

  /**
   * PUT /projects/:id
   */
async update(req, res, next) {
  try {
    const project =
      await projectService.update(
        req.params.id,
        req.body,
        req.user
      );

    return successResponse(
      res,
      project,
      "Project updated successfully"
    );
  } catch (error) {
    next(error);
  }
}

  /**
   * DELETE /projects/:id
   */
 async delete(req, res, next) {
  try {
    await projectService.delete(
      req.params.id,
      req.user
    );

    return successResponse(
      res,
      null,
      "Project deleted successfully"
    );
  } catch (error) {
    next(error);
  }
}

  /**
   * PATCH /projects/:id/status
   */
  async updateStatus(req, res, next) {
    try {
      const project =
        await projectService.updateStatus(
          req.params.id,
          req.body.status
        );

      return successResponse(
        res,
        project,
        "Project status updated."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /projects/:id/deployment
   */
  async markDeployment(req, res, next) {
    try {
      const project =
        await projectService.markDeployment(
          req.params.id
        );

      return successResponse(
        res,
        project,
        "Deployment recorded."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /projects/:projectId/runtime
   */
  async getRuntime(req, res, next) {
    try {
      const runtime =
        await projectRuntimeService.getRuntime(
          req.params.projectId,
          req.user
        );

      return successResponse(
        res,
        runtime,
        "Project runtime fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /projects/:projectId/runtime/logs
   */
  async getRuntimeLogs(req, res, next) {
    try {
      const logs =
        await projectRuntimeLogService.getRuntimeLogs(
          req.params.projectId,
          req.user,
          req.validated
        );

      return successResponse(
        res,
        logs,
        "Project runtime logs fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /projects/:projectId/health
   */
  async getHealth(req, res, next) {
    try {
      const health =
        await projectHealthService.getHealth(
          req.params.projectId,
          req.user
        );

      return successResponse(
        res,
        health,
        "Project health fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /projects/:projectId/health/history
   */
  async getHealthHistory(
    req,
    res,
    next
  ) {
    try {
      await projectRuntimeService.getRuntimeContext(
        req.params.projectId,
        req.user
      );

      const records =
        await projectHealthRepository
          .findHistoryByProject(
            req.params.projectId,
            req.validated.limit
          );

      return successResponse(
        res,
        {
          records,
        },
        "Project health history fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /projects/:projectId/health/summary
   */
  async getHealthSummary(
    req,
    res,
    next
  ) {
    try {
      await projectRuntimeService.getRuntimeContext(
        req.params.projectId,
        req.user
      );

      const records =
        await projectHealthRepository
          .findSummaryRecordsByProject(
            req.params.projectId
          );

      const summary =
        parseProjectHealthSummary(
          records
        );

      return successResponse(
        res,
        summary,
        "Project health summary fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /projects/:projectId/files
   */
  async getProjectFiles(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectFileService
          .listProjectFiles(
            req.params.projectId,
            req.validated,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project files fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /projects/:projectId/files/content
   */
  async getProjectFileContent(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectFileContentService
          .getProjectFileContent(
            req.params.projectId,
            req.validated,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project file content fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /projects/:projectId/files/content
   */
  async updateProjectFileContent(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectFileContentService
          .updateProjectFileContent(
            req.params.projectId,
            req.validated,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project file content updated successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /projects/:projectId/files
   */
  async createProjectFile(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectFileService
          .createProjectFile(
            req.params.projectId,
            req.validated,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project file created successfully.",
        201
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /projects/:projectId/files/directory
   */
  async createProjectDirectory(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectFileService
          .createProjectDirectory(
            req.params.projectId,
            req.validated,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project directory created successfully.",
        201
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /projects/:projectId/runtime/start
   */
  async startRuntime(req, res, next) {
    try {
      const runtime =
        await projectRuntimeService.start(
          req.params.projectId,
          req.user
        );

      return successResponse(
        res,
        runtime,
        "Project runtime started successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /projects/:projectId/runtime/stop
   */
  async stopRuntime(req, res, next) {
    try {
      const runtime =
        await projectRuntimeService.stop(
          req.params.projectId,
          req.user
        );

      return successResponse(
        res,
        runtime,
        "Project runtime stopped successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /projects/:projectId/runtime/restart
   */
  async restartRuntime(
    req,
    res,
    next
  ) {
    try {
      const runtime =
        await projectRuntimeService.restart(
          req.params.projectId,
          req.user
        );

      return successResponse(
        res,
        runtime,
        "Project runtime restarted successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /projects/:projectId/runtime/reload
   */
  async reloadRuntime(
    req,
    res,
    next
  ) {
    try {
      const runtime =
        await projectRuntimeService.reload(
          req.params.projectId,
          req.user
        );

      return successResponse(
        res,
        runtime,
        "Project runtime reloaded successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /projects/:projectId/files/move
   */
  async moveProjectFile(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectFileService
          .moveProjectFile(
            req.params.projectId,
            req.validated,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project file moved successfully."
      );
    } catch (error) {
      next(error);
    }
  }
  /**
   * DELETE /projects/:projectId/files
   */
  async deleteProjectFile(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectFileService
          .deleteProjectFile(
            req.params.projectId,
            req.validated,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project file deleted successfully."
      );
    } catch (error) {
      next(error);
    }
  }



    /**
   * GET /projects/:projectId/environment
   */
  async getProjectEnvironment(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectEnvService
          .getProjectEnvironment(
            req.params.projectId,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project environment fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /projects/:projectId/environment
   */
 /**
 * PUT /projects/:projectId/environment
 */
async upsertProjectEnvironmentVariable(
  req,
  res,
  next
) {
  try {
    const result =
      await projectEnvService
        .upsertProjectEnvironmentVariable(
          req.params.projectId,
          req.validated.key,
          req.validated.value,
          {
            applyRuntime:
              req.validated.applyRuntime,

            runtimeAction:
              req.validated.runtimeAction,
          },
          req.user
        );

    const message =
      result.action === "created"
        ? "Project environment variable created successfully."
        : "Project environment variable updated successfully.";

    return successResponse(
      res,
      result,
      message
    );
  } catch (error) {
    next(error);
  }
}
  /**
   * DELETE /projects/:projectId/environment
   */
/**
 * DELETE /projects/:projectId/environment
 */
async deleteProjectEnvironmentVariable(
  req,
  res,
  next
) {
  try {
    const result =
      await projectEnvService
        .deleteProjectEnvironmentVariable(
          req.params.projectId,
          req.validated.key,
          {
            applyRuntime:
              req.validated.applyRuntime,

            runtimeAction:
              req.validated.runtimeAction,
          },
          req.user
        );

    return successResponse(
      res,
      result,
      "Project environment variable deleted successfully."
    );
  } catch (error) {
    next(error);
  }
}
  /* -------------------------------------------------------
   * PROJECT DEPLOYMENT STRATEGY
   * ----------------------------------------------------- */

  /**
   * GET /projects/:projectId/deployment/strategy
   */
  async getProjectDeploymentStrategy(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectDeploymentService
          .inspectProjectDeploymentStrategy(
            req.params.projectId,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project deployment strategy detected successfully."
      );
    } catch (error) {
      next(error);
    }
  }
  /* -------------------------------------------------------
   * PROJECT DEPLOYMENT GIT INSPECTION
   * ----------------------------------------------------- */

  /**
   * GET /projects/:projectId/deployment/git
   */
  async getProjectGitInspection(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectDeploymentService
          .inspectProjectGit(
            req.params.projectId,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project Git repository inspected successfully."
      );
    } catch (error) {
      next(error);
    }
  }
  /* -------------------------------------------------------
   * PROJECT DEPLOYMENT UPDATE CHECK
   * ----------------------------------------------------- */

  /**
   * GET /projects/:projectId/deployment/updates
   */
  async getProjectDeploymentUpdates(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectDeploymentService
          .getProjectDeploymentUpdates(
            req.params.projectId,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project deployment updates checked successfully."
      );
    } catch (error) {
      next(error);
    }
  }



    /* -------------------------------------------------------
   * PROJECT DEPLOYMENT PREFLIGHT
   * ----------------------------------------------------- */

  /**
   * GET /projects/:projectId/deployment/preflight
   */
  async getProjectDeploymentPreflight(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectDeploymentService
          .getProjectDeploymentPreflight(
            req.params.projectId,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project deployment preflight completed successfully."
      );
    } catch (error) {
      next(error);
    }
  }




    /* -------------------------------------------------------
   * PROJECT DEPLOYMENT SOURCE UPDATE
   * ----------------------------------------------------- */

  /**
   * POST /projects/:projectId/deployment/source-update
   */
  async updateProjectDeploymentSource(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectDeploymentService
          .updateProjectDeploymentSource(
            req.params.projectId,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project source updated successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /* -------------------------------------------------------
   * INSTALL PROJECT DEPENDENCIES
   * ----------------------------------------------------- */

  /* -------------------------------------------------------
   * INSTALL PROJECT DEPENDENCIES
   * ----------------------------------------------------- */

  /**
   * POST /projects/:projectId/deployment/dependencies
   */
  async installProjectDependencies(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectDeploymentService
          .installProjectDependencies(
            req.params.projectId,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project dependencies installed successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /* -------------------------------------------------------
   * EXECUTE PROJECT BUILD
   * ----------------------------------------------------- */

  /**
   * POST /projects/:projectId/deployment/build
   */
  async executeProjectDeploymentBuild(
    req,
    res,
    next
  ) {
    try {
      const result =
        await projectDeploymentService
          .executeProjectBuild(
            req.params.projectId,
            req.user
          );

      return successResponse(
        res,
        result,
        "Project build completed successfully."
      );
    } catch (error) {
      next(error);
    }
  }
  /* -------------------------------------------------------
   * EXECUTE PROJECT DEPLOYMENT
   * ----------------------------------------------------- */

  /**
   * POST /projects/:projectId/deployments
   */
  async executeProjectDeployment(
    req,
    res,
    next
  ) {
    try {
      const deployment =
        await projectDeploymentService
          .executeProjectDeployment(
            req.params.projectId,
            req.user
          );

      return successResponse(
        res,
        deployment,
        "Project deployment completed successfully."
      );
    } catch (error) {
      next(error);
    }
  }

}

export default new ProjectController();



