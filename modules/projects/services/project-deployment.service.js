import projectRepository from "../repositories/project.repository.js";

import serverRepository from "../../servers/repositories/server.repository.js";

import gitManager from "../../../integrations/git/git.manager.js";

import AppError from "../../../utils/AppError.js";
import DeploymentOrchestrator from "../../../integrations/deployment/orchestration/deployment-orchestrator.js";

import {
  PROJECT_DEPLOYMENT_MESSAGES,
  PROJECT_DEPLOYMENT_PREFLIGHT_BLOCKERS,
  DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES,
} from "../constants/project-deployment.constants.js";



import projectDeploymentConfig from "../config/project-deployment.config.js";


import DeploymentContext from "../../../integrations/deployment/context/deployment.context.js";

import projectDetectorManager from "../../../integrations/deployment/detection/project-detector.manager.js";
/* -------------------------------------------------------
 * PROJECT DEPLOYMENT SERVICE
 * ----------------------------------------------------- */

class ProjectDeploymentService {
  /* -------------------------------------------------------
   * LOAD OWNED PROJECT AND SERVER
   * ----------------------------------------------------- */

  async getDeploymentContext(
    projectId,
    currentUser
  ) {
    if (!currentUser?._id) {
      throw new AppError(
        "Authentication required.",
        401
      );
    }

    const project =
      await projectRepository.findById(
        projectId
      );

    if (!project) {
      throw new AppError(
        PROJECT_DEPLOYMENT_MESSAGES
          .PROJECT_NOT_FOUND,
        404
      );
    }

    if (
      !project.createdBy ||
      project.createdBy.toString() !==
        currentUser._id.toString()
    ) {
      throw new AppError(
        PROJECT_DEPLOYMENT_MESSAGES
          .PROJECT_ACCESS_DENIED,
        403
      );
    }

    const server =
      await serverRepository
        .findByIdWithCredentials(
          project.server
        );

    if (!server) {
      throw new AppError(
        PROJECT_DEPLOYMENT_MESSAGES
          .SERVER_NOT_FOUND,
        404
      );
    }

    if (
      !server.createdBy ||
      server.createdBy.toString() !==
        currentUser._id.toString()
    ) {
      throw new AppError(
        PROJECT_DEPLOYMENT_MESSAGES
          .SERVER_ACCESS_DENIED,
        403
      );
    }

    const projectPath =
      String(
        project.deploymentPath ||
        project.workingDirectory ||
        ""
      ).trim();

    if (!projectPath) {
      throw new AppError(
        PROJECT_DEPLOYMENT_MESSAGES
          .PROJECT_PATH_MISSING,
        400
      );
    }

    return {
      project,

      server,

      projectPath,
    };
  }


    /* -------------------------------------------------------
   * RESOLVE PROJECT DEPLOYMENT STRATEGY
   * ----------------------------------------------------- */

  async resolveProjectDeploymentStrategy(
    server,
    projectPath
  ) {
    const context =
      new DeploymentContext(
        server,
        projectPath
      );

    try {
      const strategy =
        await projectDetectorManager
          .resolve(
            context
          );

      return {
        context,
        strategy,
      };
    } catch (error) {
      if (
        error?.code ===
        "PROJECT_DEPLOYMENT_STRATEGY_NOT_DETECTED"
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .DEPLOYMENT_STRATEGY_NOT_DETECTED,
          400
        );
      }

      if (
        error?.code ===
        "PROJECT_DEPLOYMENT_STRATEGY_AMBIGUOUS"
      ) {
        const appError =
          new AppError(
            PROJECT_DEPLOYMENT_MESSAGES
              .DEPLOYMENT_STRATEGY_AMBIGUOUS,
            409
          );

        appError.errors = {
          strategies:
            error.strategies ?? [],
        };

        throw appError;
      }

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError(
        PROJECT_DEPLOYMENT_MESSAGES
          .DEPLOYMENT_STRATEGY_INSPECTION_FAILED,
        500
      );
    }
  }
  /* -------------------------------------------------------
   * INSPECT PROJECT DEPLOYMENT STRATEGY
   * ----------------------------------------------------- */

  async inspectProjectDeploymentStrategy(
    projectId,
    currentUser
  ) {
    const {
      project,
      server,
      projectPath,
    } = await this.getDeploymentContext(
      projectId,
      currentUser
    );

    const context =
      new DeploymentContext(
        server,
        projectPath
      );

    try {
      const inspection =
        await projectDetectorManager
          .detect(
            context
          );

      return {
        projectId:
          project._id.toString(),

        ...inspection,
      };
    } catch (error) {
      if (
        error?.code ===
        "PROJECT_DEPLOYMENT_STRATEGY_NOT_DETECTED"
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .DEPLOYMENT_STRATEGY_NOT_DETECTED,
          400
        );
      }

      if (
        error?.code ===
        "PROJECT_DEPLOYMENT_STRATEGY_AMBIGUOUS"
      ) {
        const appError =
          new AppError(
            PROJECT_DEPLOYMENT_MESSAGES
              .DEPLOYMENT_STRATEGY_AMBIGUOUS,
            409
          );

        appError.errors = {
          strategies:
            error.strategies ?? [],
        };

        throw appError;
      }

      if (
        error?.code ===
        "PROJECT_DEPLOYMENT_STRATEGY_INSPECTION_FAILED"
      ) {
        const appError =
          new AppError(
            PROJECT_DEPLOYMENT_MESSAGES
              .DEPLOYMENT_STRATEGY_INSPECTION_FAILED,
            400
          );

        appError.errors = {
          strategy:
            error.strategy ?? null,
        };

        throw appError;
      }

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError(
        PROJECT_DEPLOYMENT_MESSAGES
          .DEPLOYMENT_STRATEGY_INSPECTION_FAILED,
        500
      );
    }
  }
  /* -------------------------------------------------------
   * INSPECT PROJECT GIT
   * ----------------------------------------------------- */

  async inspectProjectGit(
    projectId,
    currentUser
  ) {
    const {
      project,
      server,
      projectPath,
    } = await this.getDeploymentContext(
      projectId,
      currentUser
    );

    try {
      const inspection =
        await gitManager
          .inspectRepository(
            server,
            projectPath
          );

      return {
        projectId:
          project._id.toString(),

        ...inspection,
      };
    } catch {
      throw new AppError(
        PROJECT_DEPLOYMENT_MESSAGES
          .GIT_INSPECTION_FAILED,
        500
      );
    }
  }

  /* -------------------------------------------------------
   * GET PROJECT DEPLOYMENT UPDATES
   * ----------------------------------------------------- */

  async getProjectDeploymentUpdates(
    projectId,
    currentUser
  ) {
    const {
      project,
      server,
      projectPath,
    } = await this.getDeploymentContext(
      projectId,
      currentUser
    );

    try {
      const repository =
        await gitManager.isRepository(
          server,
          projectPath
        );

      if (!repository) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .GIT_REPOSITORY_REQUIRED,
          400
        );
      }

      const fetched =
        await gitManager.fetchRemote(
          server,
          projectPath
        );

      if (!fetched) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .GIT_FETCH_FAILED,
          502
        );
      }

      const [
        localCommit,
        upstream,
        tracking,
      ] = await Promise.all([
        gitManager.getCurrentCommitHash(
          server,
          projectPath
        ),

        gitManager.getUpstream(
          server,
          projectPath
        ),

        gitManager.getTrackingStatus(
          server,
          projectPath
        ),
      ]);

      if (!localCommit) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .GIT_LOCAL_COMMIT_MISSING,
          500
        );
      }

      if (
        !upstream ||
        tracking?.tracked !== true
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .GIT_UPSTREAM_MISSING,
          400
        );
      }

      const remoteCommit =
        await gitManager.getCommitHash(
          server,
          projectPath,
          upstream
        );

      if (!remoteCommit) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .GIT_REMOTE_COMMIT_MISSING,
          500
        );
      }

      if (
        !Number.isInteger(
          tracking.ahead
        ) ||
        !Number.isInteger(
          tracking.behind
        )
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .GIT_TRACKING_STATUS_FAILED,
          500
        );
      }

      return {
        projectId:
          project._id.toString(),

        repository: true,

        upstream,

        localCommit,

        remoteCommit,

        ahead:
          tracking.ahead,

        behind:
          tracking.behind,

        updateAvailable:
          tracking.behind > 0,
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError(
        PROJECT_DEPLOYMENT_MESSAGES
          .GIT_UPDATE_CHECK_FAILED,
        500
      );
    }
  }

  /* -------------------------------------------------------
   * GET PROJECT DEPLOYMENT PREFLIGHT
   * ----------------------------------------------------- */

  async getProjectDeploymentPreflight(
    projectId,
    currentUser
  ) {
    const {
      project,
      server,
      projectPath,
    } = await this.getDeploymentContext(
      projectId,
      currentUser
    );

    try {
      const blockers = [];

      const checks = {
        repository: false,

        branch: false,

        upstream: false,

        fetch: false,

        workingTreeClean: false,

        localCommit: false,

        remoteCommit: false,

        tracking: false,

        notAhead: false,

        notDiverged: false,

        updateAvailable: false,
      };

      let branch = null;

      let upstream = null;

      let localCommit = null;

      let remoteCommit = null;

      let ahead = null;

      let behind = null;

      let workingTree = null;

      /* ---------------------------------------------------
       * REPOSITORY
       * ------------------------------------------------- */

      const repository =
        await gitManager.isRepository(
          server,
          projectPath
        );

      checks.repository =
        repository === true;

      if (!checks.repository) {
        blockers.push(
          PROJECT_DEPLOYMENT_PREFLIGHT_BLOCKERS
            .NOT_REPOSITORY
        );

        return {
          projectId:
            project._id.toString(),

          ready: false,

          repository: false,

          branch,

          upstream,

          localCommit,

          remoteCommit,

          ahead,

          behind,

          updateAvailable: false,

          workingTree,

          checks,

          blockers,
        };
      }

      /* ---------------------------------------------------
       * CURRENT BRANCH
       * ------------------------------------------------- */

      branch =
        await gitManager.getCurrentBranch(
          server,
          projectPath
        );

      checks.branch =
        Boolean(branch);

      if (!checks.branch) {
        blockers.push(
          PROJECT_DEPLOYMENT_PREFLIGHT_BLOCKERS
            .BRANCH_MISSING
        );
      }

      /* ---------------------------------------------------
       * UPSTREAM
       * ------------------------------------------------- */

      upstream =
        await gitManager.getUpstream(
          server,
          projectPath
        );

      checks.upstream =
        Boolean(upstream);

      if (!checks.upstream) {
        blockers.push(
          PROJECT_DEPLOYMENT_PREFLIGHT_BLOCKERS
            .UPSTREAM_MISSING
        );
      }

      /* ---------------------------------------------------
       * FETCH
       * ------------------------------------------------- */

      const fetched =
        await gitManager.fetchRemote(
          server,
          projectPath
        );

      checks.fetch =
        fetched === true;

      if (!checks.fetch) {
        blockers.push(
          PROJECT_DEPLOYMENT_PREFLIGHT_BLOCKERS
            .FETCH_FAILED
        );
      }

      /* ---------------------------------------------------
       * LOCAL STATE
       * ------------------------------------------------- */

      const [
        resolvedLocalCommit,
        resolvedWorkingTree,
      ] = await Promise.all([
        gitManager.getCurrentCommitHash(
          server,
          projectPath
        ),

        gitManager.getWorkingTreeStatus(
          server,
          projectPath
        ),
      ]);

      localCommit =
        resolvedLocalCommit;

      workingTree =
        resolvedWorkingTree;

      checks.localCommit =
        Boolean(localCommit);

      if (!checks.localCommit) {
        blockers.push(
          PROJECT_DEPLOYMENT_PREFLIGHT_BLOCKERS
            .LOCAL_COMMIT_MISSING
        );
      }

      checks.workingTreeClean =
        workingTree?.clean === true;

      if (!checks.workingTreeClean) {
        blockers.push(
          PROJECT_DEPLOYMENT_PREFLIGHT_BLOCKERS
            .WORKING_TREE_DIRTY
        );
      }

      /* ---------------------------------------------------
       * REMOTE COMMIT
       * ------------------------------------------------- */

      if (
        checks.upstream &&
        checks.fetch
      ) {
        remoteCommit =
          await gitManager.getCommitHash(
            server,
            projectPath,
            upstream
          );
      }

      checks.remoteCommit =
        Boolean(remoteCommit);

      if (!checks.remoteCommit) {
        blockers.push(
          PROJECT_DEPLOYMENT_PREFLIGHT_BLOCKERS
            .REMOTE_COMMIT_MISSING
        );
      }

      /* ---------------------------------------------------
       * TRACKING
       * ------------------------------------------------- */

      let tracking = null;

      if (checks.upstream) {
        tracking =
          await gitManager.getTrackingStatus(
            server,
            projectPath
          );
      }

      const trackingValid =
        tracking?.tracked === true &&
        Number.isInteger(
          tracking.ahead
        ) &&
        Number.isInteger(
          tracking.behind
        );

      checks.tracking =
        trackingValid;

      if (!checks.tracking) {
        blockers.push(
          PROJECT_DEPLOYMENT_PREFLIGHT_BLOCKERS
            .TRACKING_STATUS_FAILED
        );
      }

      if (trackingValid) {
        ahead =
          tracking.ahead;

        behind =
          tracking.behind;

        checks.notAhead =
          ahead === 0;

        checks.notDiverged =
          !(
            ahead > 0 &&
            behind > 0
          );

        checks.updateAvailable =
          behind > 0;

        if (!checks.notAhead) {
          blockers.push(
            PROJECT_DEPLOYMENT_PREFLIGHT_BLOCKERS
              .LOCAL_BRANCH_AHEAD
          );
        }

        if (!checks.notDiverged) {
          blockers.push(
            PROJECT_DEPLOYMENT_PREFLIGHT_BLOCKERS
              .BRANCH_DIVERGED
          );
        }

        if (!checks.updateAvailable) {
          blockers.push(
            PROJECT_DEPLOYMENT_PREFLIGHT_BLOCKERS
              .NO_REMOTE_UPDATE
          );
        }
      }

      const ready =
        Object.values(
          checks
        ).every(
          (value) =>
            value === true
        );

      return {
        projectId:
          project._id.toString(),

        ready,

        repository: true,

        branch,

        upstream,

        localCommit,

        remoteCommit,

        ahead,

        behind,

        updateAvailable:
          checks.updateAvailable,

        workingTree,

        checks,

        blockers,
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError(
        PROJECT_DEPLOYMENT_MESSAGES
          .DEPLOYMENT_PREFLIGHT_FAILED,
        500
      );
    }
  }



  /* -------------------------------------------------------
   * EXECUTE PROJECT SOURCE UPDATE
   * ----------------------------------------------------- */

  async executeProjectSourceUpdate({
    project,
    server,
    projectPath,
    preflight,
  }) {
    try {
      if (
        !project ||
        !server ||
        !projectPath ||
        !preflight
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .SOURCE_UPDATE_FAILED,
          500
        );
      }

      if (preflight.ready !== true) {
        const error =
          new AppError(
            PROJECT_DEPLOYMENT_MESSAGES
              .SOURCE_UPDATE_PREFLIGHT_BLOCKED,
            409
          );

        error.errors = {
          blockers:
            preflight.blockers ?? [],

          preflight,
        };

        throw error;
      }

      const branch =
        preflight.branch;

      const upstream =
        preflight.upstream;

      const previousCommit =
        preflight.localCommit;

      const expectedRemoteCommit =
        preflight.remoteCommit;

      /* ---------------------------------------------------
       * CONTROLLED FAST FORWARD
       * ------------------------------------------------- */

      const fastForwarded =
        await gitManager
          .fastForwardToReference(
            server,
            projectPath,
            upstream
          );

      if (!fastForwarded) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .SOURCE_UPDATE_FAILED,
          500
        );
      }

      /* ---------------------------------------------------
       * VERIFY CURRENT AND REMOTE COMMITS
       * ------------------------------------------------- */

      const [
        currentCommit,
        remoteCommit,
        tracking,
        workingTree,
      ] = await Promise.all([
        gitManager.getCurrentCommitHash(
          server,
          projectPath
        ),

        gitManager.getCommitHash(
          server,
          projectPath,
          upstream
        ),

        gitManager.getTrackingStatus(
          server,
          projectPath
        ),

        gitManager.getWorkingTreeStatus(
          server,
          projectPath
        ),
      ]);

      const trackingValid =
        tracking?.tracked === true &&
        Number.isInteger(
          tracking.ahead
        ) &&
        Number.isInteger(
          tracking.behind
        );

      const verificationPassed =
        Boolean(currentCommit) &&
        Boolean(remoteCommit) &&
        Boolean(
          expectedRemoteCommit
        ) &&
        remoteCommit ===
          expectedRemoteCommit &&
        currentCommit ===
          expectedRemoteCommit &&
        trackingValid &&
        tracking.ahead === 0 &&
        tracking.behind === 0 &&
        workingTree?.clean === true;

      if (!verificationPassed) {
        const error =
          new AppError(
            PROJECT_DEPLOYMENT_MESSAGES
              .SOURCE_UPDATE_VERIFICATION_FAILED,
            500
          );

        error.errors = {
          expectedRemoteCommit,

          currentCommit,

          remoteCommit,

          tracking,

          workingTree,
        };

        throw error;
      }

      return {
        projectId:
          project._id.toString(),

        updated: true,

        branch,

        upstream,

        previousCommit,

        currentCommit,

        remoteCommit,

        ahead:
          tracking.ahead,

        behind:
          tracking.behind,

        workingTree,
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError(
        PROJECT_DEPLOYMENT_MESSAGES
          .SOURCE_UPDATE_FAILED,
        500
      );
    }
  }

  /* -------------------------------------------------------
   * UPDATE PROJECT DEPLOYMENT SOURCE
   * ----------------------------------------------------- */

  async updateProjectDeploymentSource(
    projectId,
    currentUser
  ) {
    const {
      project,
      server,
      projectPath,
    } = await this.getDeploymentContext(
      projectId,
      currentUser
    );

    try {
      /* ---------------------------------------------------
       * PREFLIGHT
       * ------------------------------------------------- */

      const preflight =
        await this
          .getProjectDeploymentPreflight(
            projectId,
            currentUser
          );

      return await this
        .executeProjectSourceUpdate({
          project,

          server,

          projectPath,

          preflight,
        });
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError(
        PROJECT_DEPLOYMENT_MESSAGES
          .SOURCE_UPDATE_FAILED,
        500
      );
    }
  }

  /* -------------------------------------------------------
   * INSTALL PROJECT DEPENDENCIES
   * ----------------------------------------------------- */

   /* -------------------------------------------------------
   * INSTALL PROJECT DEPENDENCIES
   * ----------------------------------------------------- */

   /* -------------------------------------------------------
   * INSTALL PROJECT DEPENDENCIES
   * ----------------------------------------------------- */

  async installProjectDependencies(
    projectId,
    currentUser
  ) {
    const {
      project,
      server,
      projectPath,
    } = await this.getDeploymentContext(
      projectId,
      currentUser
    );

    try {
      const {
        context,
        strategy,
      } = await this
        .resolveProjectDeploymentStrategy(
          server,
          projectPath
        );

      const installResult =
        await strategy
          .installDependencies(
            context
          );

      const maxOutputLength =
        projectDeploymentConfig
          .dependencies
          .maxOutputLength;

      const stdout =
        String(
          installResult.stdout ?? ""
        ).slice(
          0,
          maxOutputLength
        );

      const stderr =
        String(
          installResult.stderr ?? ""
        ).slice(
          0,
          maxOutputLength
        );

      return {
        projectId:
          project._id.toString(),

        ...installResult,

        stdout,

        stderr,
      };
        } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      if (
        error?.code ===
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_NOT_DETECTED
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .DEPENDENCY_LOCKFILE_MISSING,
          400
        );
      }

      if (
        error?.code ===
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_AMBIGUOUS
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .DEPENDENCY_LOCKFILE_AMBIGUOUS,
          409
        );
      }

      if (
        error?.code ===
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_TOOL_UNAVAILABLE
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .DEPENDENCY_PACKAGE_MANAGER_UNAVAILABLE,
          400
        );
      }

      if (
        error?.code ===
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_INSTALL_FAILED
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .DEPENDENCY_INSTALL_FAILED,
          500
        );
      }

      throw new AppError(
        PROJECT_DEPLOYMENT_MESSAGES
          .DEPENDENCY_INSTALL_FAILED,
        500
      );
    }
  }
  /* -------------------------------------------------------
   * EXECUTE PROJECT BUILD
   * ----------------------------------------------------- */

  /* -------------------------------------------------------
   * EXECUTE PROJECT BUILD
   * ----------------------------------------------------- */

  async executeProjectBuild(
    projectId,
    currentUser
  ) {
    const {
      project,
      server,
      projectPath,
    } = await this.getDeploymentContext(
      projectId,
      currentUser
    );

    try {
      const {
        context,
        strategy,
      } = await this
        .resolveProjectDeploymentStrategy(
          server,
          projectPath
        );

      const buildResult =
        await strategy.build(
          context
        );

      return {
        projectId:
          project._id.toString(),

        ...buildResult,
      };
        } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      if (
        error?.code ===
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_NOT_DETECTED
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .DEPENDENCY_LOCKFILE_MISSING,
          400
        );
      }

      if (
        error?.code ===
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_AMBIGUOUS
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .DEPENDENCY_LOCKFILE_AMBIGUOUS,
          409
        );
      }

      if (
        error?.code ===
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_TOOL_UNAVAILABLE
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .DEPENDENCY_PACKAGE_MANAGER_UNAVAILABLE,
          400
        );
      }

      if (
        error?.code ===
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .BUILD_MANIFEST_MISSING
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .BUILD_PACKAGE_JSON_MISSING,
          400
        );
      }

      if (
        error?.code ===
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .BUILD_MANIFEST_INVALID
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .BUILD_PACKAGE_JSON_INVALID,
          400
        );
      }

      if (
        error?.code ===
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .BUILD_SCRIPT_MISSING
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .BUILD_SCRIPT_MISSING,
          400
        );
      }

      if (
        error?.code ===
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .BUILD_FAILED
      ) {
        throw new AppError(
          PROJECT_DEPLOYMENT_MESSAGES
            .BUILD_FAILED,
          500,
          {
            exitCode:
              error.details
                ?.exitCode ?? null,

            timedOut:
              error.details
                ?.timedOut ?? false,

            stdout:
              error.details
                ?.stdout ?? "",

            stderr:
              error.details
                ?.stderr ?? "",
          }
        );
      }

      throw new AppError(
        PROJECT_DEPLOYMENT_MESSAGES
          .BUILD_FAILED,
        500
      );
    }
  }


async executeProjectDeploymentExecution(
  projectId,
  currentUser
) {
  const orchestrator =
    new DeploymentOrchestrator({
      deploymentService:
        this,
    });

  return orchestrator.deploy({
    projectId,

    currentUser,
  });
}


async executeProjectDeployment(
  projectId,
  currentUser
) {
  const execution =
    await this
      .executeProjectDeploymentExecution(
        projectId,
        currentUser
      );

  return execution.result();
}


}

export default new ProjectDeploymentService();
