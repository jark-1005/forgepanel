import sshManager from "../ssh/ssh.manager.js";

import projectDeploymentConfig from "../../modules/projects/config/project-deployment.config.js";

/* -------------------------------------------------------
 * GIT MANAGER
 * ----------------------------------------------------- */

class GitManager {
  /* -------------------------------------------------------
   * SHELL ESCAPE
   * ----------------------------------------------------- */

  escapeShellArgument(value) {
    return `'${String(value).replace(
      /'/g,
      `'\\''`
    )}'`;
  }

  /* -------------------------------------------------------
   * NORMALIZE OUTPUT
   * ----------------------------------------------------- */

  normalizeOutput(value) {
    return String(value ?? "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .trim();
  }

  /* -------------------------------------------------------
   * BUILD GIT COMMAND
   * ----------------------------------------------------- */

  buildGitCommand(
    projectPath,
    gitArguments
  ) {
    const pathArgument =
      this.escapeShellArgument(
        projectPath
      );

    const timeoutSeconds = Math.max(
      1,
      Math.ceil(
        projectDeploymentConfig.git
          .commandTimeoutMs / 1000
      )
    );

    return [
      "timeout",
      `${timeoutSeconds}s`,
      "git",
      "-C",
      pathArgument,
      ...gitArguments,
    ].join(" ");
  }

  /* -------------------------------------------------------
   * EXECUTE GIT COMMAND
   * ----------------------------------------------------- */

  async execute(
    server,
    projectPath,
    gitArguments
  ) {
    const command =
      this.buildGitCommand(
        projectPath,
        gitArguments
      );

    return sshManager.execute(
      server,
      command
    );
  }

  /* -------------------------------------------------------
   * IS REPOSITORY
   * ----------------------------------------------------- */

  async isRepository(
    server,
    projectPath
  ) {
    try {
      const result =
        await this.execute(
          server,
          projectPath,
          [
            "rev-parse",
            "--is-inside-work-tree",
          ]
        );

      if (result?.success !== true) {
        return false;
      }

      return (
        this.normalizeOutput(
          result.stdout
        ) === "true"
      );
    } catch {
      return false;
    }
  }

  /* -------------------------------------------------------
   * GET CURRENT BRANCH
   * ----------------------------------------------------- */

  async getCurrentBranch(
    server,
    projectPath
  ) {
    const result =
      await this.execute(
        server,
        projectPath,
        [
          "branch",
          "--show-current",
        ]
      );

    if (result?.success !== true) {
      return null;
    }

    const branch =
      this.normalizeOutput(
        result.stdout
      );

    return branch || null;
  }

  /* -------------------------------------------------------
   * GET CURRENT COMMIT
   * ----------------------------------------------------- */

  async getCurrentCommit(
    server,
    projectPath
  ) {
    const format =
      "%H%x1f%h%x1f%s%x1f%an%x1f%cI";

    const result =
      await this.execute(
        server,
        projectPath,
        [
          "log",
          "-1",
          `--pretty=format:${this.escapeShellArgument(
            format
          )}`,
        ]
      );

    if (result?.success !== true) {
      return null;
    }

    const output =
      this.normalizeOutput(
        result.stdout
      );

    if (!output) {
      return null;
    }

    const [
      hash = "",
      shortHash = "",
      message = "",
      author = "",
      timestamp = "",
    ] = output.split("\x1f");

    return {
      hash: hash || null,

      shortHash:
        shortHash || null,

      message:
        message.slice(
          0,
          projectDeploymentConfig.git
            .maxCommitMessageLength
        ) || null,

      author:
        author || null,

      timestamp:
        timestamp || null,
    };
  }

  /* -------------------------------------------------------
   * GET CURRENT COMMIT HASH
   * ----------------------------------------------------- */

  async getCurrentCommitHash(
    server,
    projectPath
  ) {
    const result =
      await this.execute(
        server,
        projectPath,
        [
          "rev-parse",
          "HEAD",
        ]
      );

    if (result?.success !== true) {
      return null;
    }

    const commit =
      this.normalizeOutput(
        result.stdout
      );

    return commit || null;
  }

  /* -------------------------------------------------------
   * GET REMOTE ORIGIN
   * ----------------------------------------------------- */

  async getRemoteOrigin(
    server,
    projectPath
  ) {
    const remoteName =
      projectDeploymentConfig.git
        .defaultRemote;

    const result =
      await this.execute(
        server,
        projectPath,
        [
          "remote",
          "get-url",
          this.escapeShellArgument(
            remoteName
          ),
        ]
      );

    if (result?.success !== true) {
      return null;
    }

    const origin =
      this.normalizeOutput(
        result.stdout
      );

    return origin || null;
  }

  /* -------------------------------------------------------
   * FETCH REMOTE
   * ----------------------------------------------------- */

  async fetchRemote(
    server,
    projectPath
  ) {
    const remoteName =
      projectDeploymentConfig.git
        .defaultRemote;

    const result =
      await this.execute(
        server,
        projectPath,
        [
          "fetch",
          "--prune",
          this.escapeShellArgument(
            remoteName
          ),
        ]
      );

    return result?.success === true;
  }

  /* -------------------------------------------------------
   * GET UPSTREAM
   * ----------------------------------------------------- */

  async getUpstream(
    server,
    projectPath
  ) {
    const result =
      await this.execute(
        server,
        projectPath,
        [
          "rev-parse",
          "--abbrev-ref",
          "--symbolic-full-name",
          "@{upstream}",
        ]
      );

    if (result?.success !== true) {
      return null;
    }

    const upstream =
      this.normalizeOutput(
        result.stdout
      );

    return upstream || null;
  }

  /* -------------------------------------------------------
   * GET COMMIT HASH
   * ----------------------------------------------------- */

  async getCommitHash(
    server,
    projectPath,
    reference
  ) {
    if (!reference) {
      return null;
    }

    const result =
      await this.execute(
        server,
        projectPath,
        [
          "rev-parse",
          "--verify",
          this.escapeShellArgument(
            reference
          ),
        ]
      );

    if (result?.success !== true) {
      return null;
    }

    const commit =
      this.normalizeOutput(
        result.stdout
      );

    return commit || null;
  }


    /* -------------------------------------------------------
   * FAST FORWARD TO REFERENCE
   * ----------------------------------------------------- */

  async fastForwardToReference(
    server,
    projectPath,
    reference
  ) {
    if (!reference) {
      return false;
    }

    const result =
      await this.execute(
        server,
        projectPath,
        [
          "merge",
          "--ff-only",
          this.escapeShellArgument(
            reference
          ),
        ]
      );

    return result?.success === true;
  }

  /* -------------------------------------------------------
   * GET WORKING TREE STATUS
   * ----------------------------------------------------- */

  async getWorkingTreeStatus(
    server,
    projectPath
  ) {
    const result =
      await this.execute(
        server,
        projectPath,
        [
          "status",
          "--porcelain",
          "--untracked-files=all",
        ]
      );

    if (result?.success !== true) {
      return {
        clean: false,
        modified: null,
        untracked: null,
      };
    }

    const output =
      this.normalizeOutput(
        result.stdout
      );

    if (!output) {
      return {
        clean: true,
        modified: 0,
        untracked: 0,
      };
    }

    const lines =
      output
        .split("\n")
        .filter(Boolean);

    const untracked =
      lines.filter(
        (line) =>
          line.startsWith("??")
      ).length;

    const modified =
      lines.filter(
        (line) =>
          !line.startsWith("??")
      ).length;

    return {
      clean:
        modified === 0 &&
        untracked === 0,

      modified,

      untracked,
    };
  }

  /* -------------------------------------------------------
   * GET TRACKING STATUS
   * ----------------------------------------------------- */

  async getTrackingStatus(
    server,
    projectPath
  ) {
    const upstream =
      await this.getUpstream(
        server,
        projectPath
      );

    if (!upstream) {
      return {
        tracked: false,
        upstream: null,
        ahead: null,
        behind: null,
      };
    }

    const trackingResult =
      await this.execute(
        server,
        projectPath,
        [
          "rev-list",
          "--left-right",
          "--count",
          "HEAD...@{upstream}",
        ]
      );

    if (
      trackingResult?.success !== true
    ) {
      return {
        tracked: true,
        upstream,
        ahead: null,
        behind: null,
      };
    }

    const output =
      this.normalizeOutput(
        trackingResult.stdout
      );

    const [
      aheadValue,
      behindValue,
    ] = output.split(/\s+/);

    const ahead =
      Number.parseInt(
        aheadValue,
        10
      );

    const behind =
      Number.parseInt(
        behindValue,
        10
      );

    return {
      tracked: true,

      upstream,

      ahead:
        Number.isInteger(ahead)
          ? ahead
          : null,

      behind:
        Number.isInteger(behind)
          ? behind
          : null,
    };
  }

  /* -------------------------------------------------------
   * INSPECT REPOSITORY
   * ----------------------------------------------------- */

  async inspectRepository(
    server,
    projectPath
  ) {
    const repository =
      await this.isRepository(
        server,
        projectPath
      );

    if (!repository) {
      return {
        repository: false,

        branch: null,

        commit: null,

        remote: null,

        workingTree: null,

        tracking: null,
      };
    }

    const [
      branch,
      commit,
      origin,
      workingTree,
      tracking,
    ] = await Promise.all([
      this.getCurrentBranch(
        server,
        projectPath
      ),

      this.getCurrentCommit(
        server,
        projectPath
      ),

      this.getRemoteOrigin(
        server,
        projectPath
      ),

      this.getWorkingTreeStatus(
        server,
        projectPath
      ),

      this.getTrackingStatus(
        server,
        projectPath
      ),
    ]);

    return {
      repository: true,

      branch,

      commit,

      remote: {
        origin,
      },

      workingTree,

      tracking,
    };
  }
}

export default new GitManager();