import serverRepository from "../../servers/repositories/server.repository.js";

import projectRepository from "../../projects/repositories/project.repository.js";

import sshManager from "../../../integrations/ssh/ssh.manager.js";

import gitCommandService from "./git-command.service.js";

import AppError from "../../../utils/AppError.js";

import GIT_CONSTANTS from "../constants/git.constants.js";

import gitAuthService from "./git-auth.service.js";


import gitOperationService from "./git-operation.service.js";
import gitCredentialRepository from "../../git-credentials/repositories/git-credentials.repository.js";

import {
  shellEscape,
  validateBranchName,
  validateCommitHash,
  normalizeRepository,
  detectGitProvider,
  maskRepositoryUrl,
} from "../utils/git.utils.js";

class GitService {
  /*
  -------------------------------------------------------
  GET SERVER
  -------------------------------------------------------
  */

  async getServer(serverId) {
    const server =
      await serverRepository.findById(
        serverId
      );

    if (!server) {
      throw new AppError(
        "Server not found.",
        404
      );
    }

    return server;
  }

  /*
  -------------------------------------------------------
  GET PROJECT
  -------------------------------------------------------
  */

  async getProject(projectId) {
    const project =
      await projectRepository.findById(
        projectId
      );

    if (!project) {
      throw new AppError(
        "Project not found.",
        404
      );
    }

    return project;
  }

  /*
  -------------------------------------------------------
  GET PROJECT CONTEXT
  -------------------------------------------------------
  */

  async getProjectContext(
    serverId,
    projectId
  ) {
    const [
      server,
      project,
    ] =
      await Promise.all([
        this.getServer(
          serverId
        ),

        this.getProject(
          projectId
        ),
      ]);

    const projectServerId =
      project.server?._id ||
      project.server;

    if (
      !projectServerId ||
      projectServerId.toString() !==
        server._id.toString()
    ) {
      throw new AppError(
        "Project does not belong to the selected server.",
        409
      );
    }

    if (
      !project.workingDirectory
    ) {
      throw new AppError(
        "Project working directory is not configured.",
        400
      );
    }

    return {
      server,
      project,
      directory:
        project.workingDirectory,
    };
  }



  /*
-------------------------------------------------------
RESOLVE GIT CREDENTIAL
-------------------------------------------------------
*/

async resolveCredential(
  credentialId,
  currentUser,
  provider = null
) {
  /*
  -------------------------------------------------------
  EXPLICIT CREDENTIAL
  -------------------------------------------------------
  */

  if (credentialId) {
    return gitAuthService.resolveCredential(
      credentialId,
      currentUser
    );
  }

  /*
  -------------------------------------------------------
  DEFAULT CREDENTIAL
  -------------------------------------------------------
  */

  if (
    provider &&
    currentUser
  ) {
    const credential =
      await gitCredentialRepository.findDefaultWithSecret(
        currentUser._id,
        provider
      );

    return credential ||
      null;
  }

  return null;
}
  /*
  -------------------------------------------------------
  CHECK GIT INSTALLATION
  -------------------------------------------------------
  */

  async checkInstallation(
    serverId
  ) {
    const server =
      await this.getServer(
        serverId
      );

    const result =
      await sshManager.execute(
        server,
        "git --version"
      );

    return {
      installed:
        result.success,

      version:
        result.success
          ? result.stdout.trim()
          : "",

      error:
        result.success
          ? ""
          : result.stderr,
    };
  }

  /*
  -------------------------------------------------------
  CLONE REPOSITORY
  -------------------------------------------------------
  */

  /*
-------------------------------------------------------
CLONE REPOSITORY
-------------------------------------------------------
*/

async clone(
  serverId,
  repository,
  directory,
  branch =
    GIT_CONSTANTS.DEFAULT_BRANCH,
  credentialId = null,
  currentUser = null
) {
  const server =
    await this.getServer(
      serverId
    );

  const normalizedRepository =
    normalizeRepository(
      repository
    );

  const normalizedBranch =
    validateBranchName(
      branch
    );

  const provider =
    detectGitProvider(
      normalizedRepository
    );

  const credential =
    currentUser
      ? await this.resolveCredential(
          credentialId,
          currentUser,
          provider
        )
      : null;

  const destinationCheck =
    await sshManager.execute(
      server,
      [
        "test",
        "!",
        "-e",
        shellEscape(
          directory
        ),
      ].join(" ")
    );

  if (
    !destinationCheck.success
  ) {
    throw new AppError(
      "Git clone destination already exists.",
      409
    );
  }

  const command = [
    "git",
    "clone",

    "--branch",
    shellEscape(
      normalizedBranch
    ),

    "--single-branch",

    "--",

    shellEscape(
      normalizedRepository
    ),

    shellEscape(
      directory
    ),
  ].join(" ");

  const result =
    await gitOperationService.execute({
      operation:
        "clone",

      serverId,

      handler:
        async ({
          onStdout,
          onStderr,
        }) => {
          return gitAuthService.execute(
            server,
            credential,
            command,
            {
              onStdout,

              onStderr,
            }
          );
        },
    });

  return {
    success:
      true,

    operationId:
      result.operationId,

    repository:
      maskRepositoryUrl(
        normalizedRepository
      ),

    directory,

    branch:
      normalizedBranch,

    provider,

    credentialUsed:
      Boolean(
        credential
      ),

    output:
      result.stdout,
  };
}


/*
-------------------------------------------------------
EXECUTE PROJECT GIT COMMAND
-------------------------------------------------------
*/

async executeProjectCommand(
  server,
  project,
  directory,
  command,
  currentUser = null,
  credentialId = null,
  handlers = null
) {
  const repository =
    project.repository ||
    project.repositoryUrl ||
    "";

  const provider =
    repository
      ? detectGitProvider(
          repository
        )
      : null;

  const resolvedCredentialId =
    credentialId ||
    project.gitCredential ||
    null;

  const credential =
    currentUser
      ? await this.resolveCredential(
          resolvedCredentialId,
          currentUser,
          provider
        )
      : null;

  return gitAuthService.execute(
    server,
    credential,
    [
      "git",
      "-C",

      shellEscape(
        directory
      ),

      command,
    ].join(" "),
    handlers
  );
}
  /*
  -------------------------------------------------------
  PULL PROJECT
  -------------------------------------------------------
  */

/*
-------------------------------------------------------
PULL PROJECT
-------------------------------------------------------
*/

async pull(
  serverId,
  projectId,
  currentUser = null,
  credentialId = null
) {
  const {
    server,
    project,
    directory,
  } =
    await this.getProjectContext(
      serverId,
      projectId
    );

  const branch =
    validateBranchName(
      project.branch ||
        GIT_CONSTANTS.DEFAULT_BRANCH
    );

  await this.ensureRepository(
    server,
    directory
  );

  return gitOperationService.execute({
    operation:
      "pull",

    serverId,

    projectId,

    handler:
      async ({
        onStdout,
        onStderr,
      }) => {
        const handlers = {
          onStdout,

          onStderr,
        };

        const fetchResult =
          await this.executeProjectCommand(
            server,
            project,
            directory,
            "fetch --all --prune",
            currentUser,
            credentialId,
            handlers
          );

        if (
          !fetchResult.success
        ) {
          throw new AppError(
            fetchResult.stderr ||
            "Git fetch failed.",
            500
          );
        }

        return this.executeProjectCommand(
          server,
          project,
          directory,
          [
            "pull",
            "--ff-only",

            GIT_CONSTANTS.DEFAULT_REMOTE,

            shellEscape(
              branch
            ),
          ].join(" "),
          currentUser,
          credentialId,
          handlers
        );
      },
  });
}
 /*
-------------------------------------------------------
FETCH PROJECT
-------------------------------------------------------
*/

async fetch(
  serverId,
  projectId,
  currentUser = null,
  credentialId = null
) {
  const {
    server,
    project,
    directory,
  } =
    await this.getProjectContext(
      serverId,
      projectId
    );

  await this.ensureRepository(
    server,
    directory
  );

  return gitOperationService.execute({
    operation:
      "fetch",

    serverId,

    projectId,

    handler:
      async ({
        onStdout,
        onStderr,
      }) => {
        return this.executeProjectCommand(
          server,
          project,
          directory,
          "fetch --all --prune",
          currentUser,
          credentialId,
          {
            onStdout,

            onStderr,
          }
        );
      },
  });
}

  /*
  -------------------------------------------------------
  LIST BRANCHES
  -------------------------------------------------------
  */

  async branches(
    serverId,
    projectId
  ) {
    const {
      server,
      directory,
    } =
      await this.getProjectContext(
        serverId,
        projectId
      );

    await this.ensureRepository(
      server,
      directory
    );

    const result =
      await gitCommandService.executeOrThrow(
        server,
        directory,
        "branch -a --format='%(refname:short)'",
        "Unable to load Git branches."
      );

    return result.stdout
      .split("\n")
      .map(
        (branch) =>
          branch.trim()
      )
      .filter(Boolean)
      .slice(
        0,
        GIT_CONSTANTS.MAX_BRANCHES
      );
  }

  /*
  -------------------------------------------------------
  CHECKOUT BRANCH
  -------------------------------------------------------
  */

  async checkout(
    serverId,
    projectId,
    branch
  ) {
    const {
      server,
      directory,
    } =
      await this.getProjectContext(
        serverId,
        projectId
      );

    const normalizedBranch =
      validateBranchName(
        branch
      );

    await this.ensureRepository(
      server,
      directory
    );

    await gitCommandService.executeOrThrow(
      server,
      directory,
      "fetch --all --prune",
      "Git fetch failed."
    );

    /*
    -------------------------------------------------------
    CHECK LOCAL BRANCH
    -------------------------------------------------------
    */

    const localBranch =
      await gitCommandService.execute(
        server,
        directory,
        [
          "show-ref",
          "--verify",
          "--quiet",

          shellEscape(
            `refs/heads/${normalizedBranch}`
          ),
        ].join(" ")
      );

    if (
      localBranch.success
    ) {
      return gitCommandService.executeOrThrow(
        server,
        directory,
        [
          "checkout",
          "--",

          shellEscape(
            normalizedBranch
          ),
        ].join(" "),
        "Git checkout failed."
      );
    }

    /*
    -------------------------------------------------------
    CHECKOUT REMOTE BRANCH
    -------------------------------------------------------
    */

    return gitCommandService.executeOrThrow(
      server,
      directory,
      [
        "checkout",
        "-b",

        shellEscape(
          normalizedBranch
        ),

        "--track",

        shellEscape(
          `${GIT_CONSTANTS.DEFAULT_REMOTE}/${normalizedBranch}`
        ),
      ].join(" "),
      "Git remote branch checkout failed."
    );
  }

  /*
  -------------------------------------------------------
  CHECKOUT COMMIT
  -------------------------------------------------------
  */

  async checkoutCommit(
    serverId,
    projectId,
    commitHash
  ) {
    const {
      server,
      directory,
    } =
      await this.getProjectContext(
        serverId,
        projectId
      );

    const normalizedCommit =
      validateCommitHash(
        commitHash
      );

    await this.ensureRepository(
      server,
      directory
    );

    return gitCommandService.executeOrThrow(
      server,
      directory,
      [
        "checkout",
        "--detach",

        shellEscape(
          normalizedCommit
        ),
      ].join(" "),
      "Git commit checkout failed."
    );
  }

  /*
  -------------------------------------------------------
  STATUS
  -------------------------------------------------------
  */

  async status(
    serverId,
    projectId
  ) {
    const {
      server,
      directory,
    } =
      await this.getProjectContext(
        serverId,
        projectId
      );

    await this.ensureRepository(
      server,
      directory
    );

    const result =
      await gitCommandService.executeOrThrow(
        server,
        directory,
        "status --porcelain=v1 --branch",
        "Unable to load Git status."
      );

    const lines =
      result.stdout
        .split("\n")
        .filter(Boolean);

    const branch =
      lines.shift() ||
      "";

    return {
      branch,

      clean:
        lines.length ===
        0,

      changes:
        lines,
    };
  }

  /*
  -------------------------------------------------------
  CURRENT BRANCH
  -------------------------------------------------------
  */

  async currentBranch(
    serverId,
    projectId
  ) {
    const {
      server,
      directory,
    } =
      await this.getProjectContext(
        serverId,
        projectId
      );

    await this.ensureRepository(
      server,
      directory
    );

    const result =
      await gitCommandService.executeOrThrow(
        server,
        directory,
        "branch --show-current",
        "Unable to detect current Git branch."
      );

    return {
      branch:
        result.stdout.trim(),
    };
  }

  /*
  -------------------------------------------------------
  CURRENT COMMIT
  -------------------------------------------------------
  */

  async currentCommit(
    serverId,
    projectId
  ) {
    const {
      server,
      directory,
    } =
      await this.getProjectContext(
        serverId,
        projectId
      );

    await this.ensureRepository(
      server,
      directory
    );

    const result =
      await gitCommandService.executeOrThrow(
        server,
        directory,
        "rev-parse HEAD",
        "Unable to detect current Git commit."
      );

    return {
      commitHash:
        result.stdout.trim(),
    };
  }

  /*
  -------------------------------------------------------
  COMMIT HISTORY
  -------------------------------------------------------
  */

  async history(
    serverId,
    projectId,
    limit =
      GIT_CONSTANTS.MAX_COMMIT_HISTORY
  ) {
    const {
      server,
      directory,
    } =
      await this.getProjectContext(
        serverId,
        projectId
      );

    await this.ensureRepository(
      server,
      directory
    );

    const safeLimit =
      Math.min(
        Math.max(
          Number(limit) ||
            20,
          1
        ),
        GIT_CONSTANTS.MAX_COMMIT_HISTORY
      );

    const separator =
      "__FORGEPANEL_GIT_SEPARATOR__";

    const result =
      await gitCommandService.executeOrThrow(
        server,
        directory,
        [
          "log",

          `-${safeLimit}`,

          `--pretty=format:%H${separator}%h${separator}%an${separator}%ae${separator}%aI${separator}%s`,
        ].join(" "),
        "Unable to load Git history."
      );

    return result.stdout
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const parts =
          line.split(
            separator
          );

        const [
          hash,
          shortHash,
          author,
          email,
          date,
          ...messageParts
        ] =
          parts;

        return {
          hash,

          shortHash,

          author,

          email,

          date,

          message:
            messageParts.join(
              separator
            ),
        };
      });
  }

  /*
  -------------------------------------------------------
  REMOTE
  -------------------------------------------------------
  */

  async remote(
    serverId,
    projectId
  ) {
    const {
      server,
      directory,
    } =
      await this.getProjectContext(
        serverId,
        projectId
      );

    await this.ensureRepository(
      server,
      directory
    );

    const result =
      await gitCommandService.executeOrThrow(
        server,
        directory,
        [
          "remote",
          "get-url",

          GIT_CONSTANTS.DEFAULT_REMOTE,
        ].join(" "),
        "Unable to load Git remote."
      );

    const remote =
      result.stdout.trim();

    return {
      remote:
        maskRepositoryUrl(
          remote
        ),

      provider:
        detectGitProvider(
          remote
        ),
    };
  }

  /*
  -------------------------------------------------------
  ENSURE REPOSITORY
  -------------------------------------------------------
  */

  async ensureRepository(
    server,
    directory
  ) {
    const isRepository =
      await gitCommandService.isRepository(
        server,
        directory
      );

    if (!isRepository) {
      throw new AppError(
        "The project working directory is not a Git repository.",
        400
      );
    }

    return true;
  }
}

export default new GitService();