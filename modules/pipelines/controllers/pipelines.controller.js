// pipelines.controller.js

import pipelinesService from "../services/pipelines.service.js";
import { successResponse } from "../../../utils/response.js";

class PipelinesController {
  async list(req, res, next) {
    try {
      const data = await pipelinesService.list(req.params.serverId);

      return successResponse(res, data, "Pipelines fetched successfully.");
    } catch (error) {
      next(error);
    }
  }

  async get(req, res, next) {
    try {
      const data = await pipelinesService.get(req.params.pipelineId);

      return successResponse(res, data, "Pipeline fetched successfully.");
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const { name, repoUrl, branch, deployPath, commands } = req.body;

      const data = await pipelinesService.create(req.params.serverId, {
        name,
        repoUrl,
        branch,
        deployPath,
        commands,
      });

      return successResponse(res, data, "Pipeline created successfully.");
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const { name, repoUrl, branch, deployPath, commands } = req.body;

      const data = await pipelinesService.update(req.params.pipelineId, {
        name,
        repoUrl,
        branch,
        deployPath,
        commands,
      });

      return successResponse(res, data, "Pipeline updated successfully.");
    } catch (error) {
      next(error);
    }
  }

  async delete(req, res, next) {
    try {
      const data = await pipelinesService.delete(req.params.pipelineId);

      return successResponse(res, data, "Pipeline deleted successfully.");
    } catch (error) {
      next(error);
    }
  }

  async run(req, res, next) {
    try {
      const triggeredBy = req.user?.id || "manual";
      const data = await pipelinesService.run(req.params.pipelineId, triggeredBy);

      return successResponse(res, data, "Pipeline run completed successfully.");
    } catch (error) {
      next(error);
    }
  }

  async listRuns(req, res, next) {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : undefined;
      const data = await pipelinesService.listRuns(req.params.pipelineId, limit);

      return successResponse(res, data, "Pipeline runs fetched successfully.");
    } catch (error) {
      next(error);
    }
  }

  async getRun(req, res, next) {
    try {
      const data = await pipelinesService.getRun(req.params.runId);

      return successResponse(res, data, "Pipeline run fetched successfully.");
    } catch (error) {
      next(error);
    }
  }
}

export default new PipelinesController();
