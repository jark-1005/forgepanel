import deploymentService from "../services/deployments.service.js";
import { successResponse } from "../../../utils/response.js";

class DeploymentController {
  /**
   * POST /deployments
   */
  async create(req, res, next) {
    try {
    const deployment = await deploymentService.create(
  req.validated,
  req.user
);
      return successResponse(
        res,
        deployment,
        "Deployment created successfully.",
        201
      );
    } catch (error) {
      next(error);
    }
  }
/*
-------------------------------------------------------
CANCEL DEPLOYMENT
-------------------------------------------------------
*/

async cancel(req, res, next) {
  try {
    const deployment =
      await deploymentService.cancel(
        req.params.id,
        req.user
      );

    return successResponse(
      res,
      deployment,
      "Deployment cancelled successfully."
    );
  } catch (error) {
    next(error);
  }
}


/*
-------------------------------------------------------
ROLLBACK DEPLOYMENT
-------------------------------------------------------
*/

async rollback(req, res, next) {
  try {
    const deployment =
      await deploymentService.rollback(
        req.params.id,
        req.user
      );

    return successResponse(
      res,
      deployment,
      "Rollback deployment queued successfully.",
      201
    );
  } catch (error) {
    next(error);
  }
}
  /**
   * GET /deployments
   */
  async getAll(req, res, next) {
    try {
      const deployments =
        await deploymentService.getAll(
    req.user,
    req.query
);

      return successResponse(
        res,
        deployments,
        "Deployments fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /deployments/:id
   */
  async getById(req, res, next) {
    try {
      const deployment =
        await deploymentService.getById(
    req.params.id,
    req.user
);

      return successResponse(
        res,
        deployment,
        "Deployment fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /deployments/project/:projectId
   */
  async getByProject(req, res, next) {
    try {
      const deployments =
        await deploymentService.getByProject(
    req.params.projectId,
    req.user
);

      return successResponse(
        res,
        deployments,
        "Project deployments fetched."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /deployments/server/:serverId
   */
  async getByServer(req, res, next) {
    try {
      const deployments =
        await deploymentService.getByServer(
    req.params.serverId,
    req.user
);

      return successResponse(
        res,
        deployments,
        "Server deployments fetched."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /deployments/:id/status
   */
  async updateStatus(req, res, next) {
    try {
      const deployment =
        await deploymentService.updateStatus(
    req.params.id,
    req.body.status,
    req.user
);

      return successResponse(
        res,
        deployment,
        "Deployment status updated."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /deployments/:id
   */
  async delete(req, res, next) {
    try {
      await deploymentService.delete(
    req.params.id,
    req.user
);

      return successResponse(
        res,
        null,
        "Deployment deleted."
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new DeploymentController();