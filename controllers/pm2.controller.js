// pm2.controller.js

import pm2Service from "../services/pm2.service.js";
import { successResponse } from "../../../utils/response.js";

class PM2Controller {
  async list(req, res, next) {
    try {
      const data = await pm2Service.list(req.params.serverId);

      return successResponse(
        res,
        data,
        "PM2 processes fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async describe(req, res, next) {
    try {
      const data = await pm2Service.describe(
        req.params.serverId,
        req.params.appName
      );

      return successResponse(
        res,
        data,
        "Application details fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async restart(req, res, next) {
    try {
      const data = await pm2Service.restart(
        req.body.serverId,
        req.body.appName
      );

      return successResponse(
        res,
        data,
        "Application restarted successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async reload(req, res, next) {
    try {
      const data = await pm2Service.reload(
        req.body.serverId,
        req.body.appName
      );

      return successResponse(
        res,
        data,
        "Application reloaded successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async start(req, res, next) {
    try {
      const data = await pm2Service.start(
        req.body.serverId,
        req.body.appName
      );

      return successResponse(
        res,
        data,
        "Application started successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async stop(req, res, next) {
    try {
      const data = await pm2Service.stop(
        req.body.serverId,
        req.body.appName
      );

      return successResponse(
        res,
        data,
        "Application stopped successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async delete(req, res, next) {
    try {
      const data = await pm2Service.delete(
        req.body.serverId,
        req.body.appName
      );

      return successResponse(
        res,
        data,
        "Application deleted successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async logs(req, res, next) {
    try {
      const data = await pm2Service.logs(
        req.params.serverId,
        req.params.appName,
        req.query.lines
      );

      return successResponse(
        res,
        data,
        "Logs fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async flushLogs(req, res, next) {
    try {
      const data = await pm2Service.flushLogs(
        req.body.serverId,
        req.body.appName
      );

      return successResponse(
        res,
        data,
        "Logs flushed successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async save(req, res, next) {
    try {
      const data = await pm2Service.save(
        req.body.serverId
      );

      return successResponse(
        res,
        data,
        "PM2 state saved successfully."
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new PM2Controller();
