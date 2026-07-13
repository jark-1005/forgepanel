import gitCredentialService from "../services/git-credentials.service.js";

import {
  successResponse,
} from "../../../utils/response.js";

class GitCredentialController {
  async create(
    req,
    res,
    next
  ) {
    try {
      const credential =
        await gitCredentialService.create(
          req.validated,
          req.user
        );

      return successResponse(
        res,
        credential,
        "Git credential created successfully.",
        201
      );
    } catch (error) {
      next(error);
    }
  }

  async getAll(
    req,
    res,
    next
  ) {
    try {
      const credentials =
        await gitCredentialService.getAll(
          req.user,
          req.validated
        );

      return successResponse(
        res,
        credentials,
        "Git credentials fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async getById(
    req,
    res,
    next
  ) {
    try {
      const credential =
        await gitCredentialService.getById(
          req.validated.id,
          req.user
        );

      return successResponse(
        res,
        credential,
        "Git credential fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async getByProvider(
    req,
    res,
    next
  ) {
    try {
      const credentials =
        await gitCredentialService.getByProvider(
          req.validated.provider,
          req.user
        );

      return successResponse(
        res,
        credentials,
        "Git credentials fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async update(
    req,
    res,
    next
  ) {
    try {
      const credential =
        await gitCredentialService.update(
          req.params.id,
          req.validated,
          req.user
        );

      return successResponse(
        res,
        credential,
        "Git credential updated successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async setDefault(
    req,
    res,
    next
  ) {
    try {
      const credential =
        await gitCredentialService.setDefault(
          req.validated.id,
          req.user
        );

      return successResponse(
        res,
        credential,
        "Default Git credential updated successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async delete(
    req,
    res,
    next
  ) {
    try {
      const result =
        await gitCredentialService.delete(
          req.validated.id,
          req.user
        );

      return successResponse(
        res,
        result,
        "Git credential deleted successfully."
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new GitCredentialController();