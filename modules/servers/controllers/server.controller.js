import serverService from "../services/server.service.js";
import { successResponse } from "../../../utils/response.js";

class ServerController {
  /**
   * POST /servers
   */
  async create(req, res, next) {
    try {
      // FIX: `server` was never assigned — the call result was
      // discarded and successResponse() referenced an undefined
      // variable, throwing a ReferenceError on every request.
      const server = await serverService.create(
        req.validated,
        req.user
      );

      return successResponse(
        res,
        server,
        "Server created successfully.",
        201
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /servers
   */
  async getAll(req, res, next) {
    try {
      const servers = await serverService.getAll(
        req.query
      );

      return successResponse(
        res,
        servers,
        "Servers fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /servers/:id
   */
  async getById(req, res, next) {
    try {
      const server =
        await serverService.getById(req.params.id);

      return successResponse(
        res,
        server,
        "Server fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /servers/:id
   */
  async update(req, res, next) {
    try {
      const server =
        await serverService.update(
          req.params.id,
          req.validated,
          req.user
        );

      return successResponse(
        res,
        server,
        "Server updated successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /servers/:id
   */
  async delete(req, res, next) {
    try {
      await serverService.delete(req.params.id);

      return successResponse(
        res,
        null,
        "Server deleted successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /servers/:id/test
   */
  async testConnection(req, res, next) {
    try {
      const result =
        await serverService.testConnection(
          req.params.id
        );

      return successResponse(
        res,
        result,
        "SSH connection test completed."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /servers/:id/status
   */
  async updateStatus(req, res, next) {
    try {
      const server =
        await serverService.updateStatus(
          req.params.id,
          req.body.status
        );

      return successResponse(
        res,
        server,
        "Server status updated."
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new ServerController();