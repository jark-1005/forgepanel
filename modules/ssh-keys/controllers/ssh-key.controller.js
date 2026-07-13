import sshKeyService from "../services/ssh-key.service.js";
import { successResponse } from "../../../utils/response.js";

class SSHKeyController {
  /**
   * POST /ssh-keys
   */
  async create(req, res, next) {
    try {
      const sshKey =
        await sshKeyService.create(
          req.validated,
          req.user
        );

      return successResponse(
        res,
        sshKey,
        "SSH key created successfully.",
        201
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /ssh-keys
   */
  async getAll(req, res, next) {
    try {
      const sshKeys =
        await sshKeyService.getAll(
          req.query
        );

      return successResponse(
        res,
        sshKeys,
        "SSH keys fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /ssh-keys/:id
   */
  async getById(req, res, next) {
    try {
      const sshKey =
        await sshKeyService.getById(
          req.params.id
        );

      return successResponse(
        res,
        sshKey,
        "SSH key fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /ssh-keys/:id
   */
  async update(req, res, next) {
    try {
      const sshKey =
        await sshKeyService.update(
          req.params.id,
          req.validated
        );

      return successResponse(
        res,
        sshKey,
        "SSH key updated successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /ssh-keys/:id
   */
  async delete(req, res, next) {
    try {
      await sshKeyService.delete(
        req.params.id
      );

      return successResponse(
        res,
        null,
        "SSH key deleted successfully."
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new SSHKeyController();