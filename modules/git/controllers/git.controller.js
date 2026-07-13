import gitService from "../services/git.service.js";

import {
  successResponse,
} from "../../../utils/response.js";

class GitController {
  /*
  -------------------------------------------------------
  CHECK GIT INSTALLATION
  -------------------------------------------------------
  */

  async checkInstallation(
    req,
    res,
    next
  ) {
    try {
      const result =
        await gitService.checkInstallation(
          req.validated.serverId
        );

      return successResponse(
        res,
        result,
        "Git installation status loaded."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  CLONE REPOSITORY
  -------------------------------------------------------
  */

  async clone(
    req,
    res,
    next
  ) {
    try {
      const {
        serverId,
        repository,
        directory,
        branch,
        credentialId,
      } =
        req.validated;

      const result =
        await gitService.clone(
          serverId,
          repository,
          directory,
          branch,
          credentialId,
          req.user
        );

      return successResponse(
        res,
        result,
        "Repository cloned successfully.",
        201
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  PULL
  -------------------------------------------------------
  */

  async pull(
    req,
    res,
    next
  ) {
    try {
      const {
        serverId,
        projectId,
        credentialId,
      } =
        req.validated;

      const result =
        await gitService.pull(
          serverId,
          projectId,
          req.user,
          credentialId
        );

      return successResponse(
        res,
        result,
        "Repository pulled successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  FETCH
  -------------------------------------------------------
  */

  async fetch(
    req,
    res,
    next
  ) {
    try {
      const {
        serverId,
        projectId,
        credentialId,
      } =
        req.validated;

      const result =
        await gitService.fetch(
          serverId,
          projectId,
          req.user,
          credentialId
        );

      return successResponse(
        res,
        result,
        "Repository fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  CHECKOUT BRANCH
  -------------------------------------------------------
  */

  async checkout(
    req,
    res,
    next
  ) {
    try {
      const {
        serverId,
        projectId,
        branch,
      } =
        req.validated;

      const result =
        await gitService.checkout(
          serverId,
          projectId,
          branch
        );

      return successResponse(
        res,
        result,
        "Branch checked out successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  CHECKOUT COMMIT
  -------------------------------------------------------
  */

  async checkoutCommit(
    req,
    res,
    next
  ) {
    try {
      const {
        serverId,
        projectId,
        commitHash,
      } =
        req.validated;

      const result =
        await gitService.checkoutCommit(
          serverId,
          projectId,
          commitHash
        );

      return successResponse(
        res,
        result,
        "Commit checked out successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  STATUS
  -------------------------------------------------------
  */

  async status(
    req,
    res,
    next
  ) {
    try {
      const {
        serverId,
        projectId,
      } =
        req.validated;

      const result =
        await gitService.status(
          serverId,
          projectId
        );

      return successResponse(
        res,
        result,
        "Git status loaded successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  BRANCHES
  -------------------------------------------------------
  */

  async branches(
    req,
    res,
    next
  ) {
    try {
      const {
        serverId,
        projectId,
      } =
        req.validated;

      const result =
        await gitService.branches(
          serverId,
          projectId
        );

      return successResponse(
        res,
        result,
        "Git branches loaded successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  CURRENT BRANCH
  -------------------------------------------------------
  */

  async currentBranch(
    req,
    res,
    next
  ) {
    try {
      const {
        serverId,
        projectId,
      } =
        req.validated;

      const result =
        await gitService.currentBranch(
          serverId,
          projectId
        );

      return successResponse(
        res,
        result,
        "Current Git branch loaded."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  CURRENT COMMIT
  -------------------------------------------------------
  */

  async currentCommit(
    req,
    res,
    next
  ) {
    try {
      const {
        serverId,
        projectId,
      } =
        req.validated;

      const result =
        await gitService.currentCommit(
          serverId,
          projectId
        );

      return successResponse(
        res,
        result,
        "Current Git commit loaded."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  HISTORY
  -------------------------------------------------------
  */

  async history(
    req,
    res,
    next
  ) {
    try {
      const {
        serverId,
        projectId,
        limit,
      } =
        req.validated;

      const result =
        await gitService.history(
          serverId,
          projectId,
          limit
        );

      return successResponse(
        res,
        result,
        "Git history loaded successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  REMOTE
  -------------------------------------------------------
  */

  async remote(
    req,
    res,
    next
  ) {
    try {
      const {
        serverId,
        projectId,
      } =
        req.validated;

      const result =
        await gitService.remote(
          serverId,
          projectId
        );

      return successResponse(
        res,
        result,
        "Git remote loaded successfully."
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new GitController();