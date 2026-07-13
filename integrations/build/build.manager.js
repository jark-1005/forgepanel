import sshManager from "../ssh/ssh.manager.js";

import projectDeploymentConfig from "../../modules/projects/config/project-deployment.config.js";

/* -------------------------------------------------------
 * BUILD MANAGER
 * ----------------------------------------------------- */

class BuildManager {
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
   * LIMIT OUTPUT
   * ----------------------------------------------------- */

  limitOutput(value) {
    const normalized =
      this.normalizeOutput(value);

    const maxOutputLength =
      projectDeploymentConfig
        .build
        .maxOutputLength;

    if (
      normalized.length <=
      maxOutputLength
    ) {
      return normalized;
    }

    return normalized.slice(
      normalized.length -
        maxOutputLength
    );
  }

  /* -------------------------------------------------------
   * FILE EXISTS
   * ----------------------------------------------------- */

  async fileExists(
    server,
    projectPath,
    fileName
  ) {
    const path =
      `${String(projectPath).replace(
        /\/+$/,
        ""
      )}/${fileName}`;

    const command = [
      "test",
      "-f",
      this.escapeShellArgument(path),
    ].join(" ");

    try {
      const result =
        await sshManager.execute(
          server,
          command
        );

      return result?.success === true;
    } catch {
      return false;
    }
  }

  /* -------------------------------------------------------
   * PACKAGE JSON EXISTS
   * ----------------------------------------------------- */

  async packageJsonExists(
    server,
    projectPath
  ) {
    return this.fileExists(
      server,
      projectPath,
      "package.json"
    );
  }

  /* -------------------------------------------------------
   * READ PACKAGE JSON
   * ----------------------------------------------------- */

  async readPackageJson(
    server,
    projectPath
  ) {
    const path =
      `${String(projectPath).replace(
        /\/+$/,
        ""
      )}/package.json`;

    const command = [
      "cat",
      "--",
      this.escapeShellArgument(path),
    ].join(" ");

    try {
      const result =
        await sshManager.execute(
          server,
          command
        );

      if (result?.success !== true) {
        return {
          success: false,

          valid: false,

          packageJson: null,
        };
      }

      const stdout =
        this.normalizeOutput(
          result?.stdout
        );

      try {
        const packageJson =
          JSON.parse(stdout);

        return {
          success: true,

          valid: true,

          packageJson,
        };
      } catch {
        return {
          success: true,

          valid: false,

          packageJson: null,
        };
      }
    } catch {
      return {
        success: false,

        valid: false,

        packageJson: null,
      };
    }
  }

  /* -------------------------------------------------------
   * GET BUILD SCRIPT
   * ----------------------------------------------------- */

  getBuildScript(packageJson) {
    const scriptName =
      projectDeploymentConfig
        .build
        .scriptName;

    const buildScript =
      packageJson
        ?.scripts
        ?.[scriptName];

    if (
      typeof buildScript !==
      "string"
    ) {
      return null;
    }

    const normalized =
      buildScript.trim();

    return normalized || null;
  }

  /* -------------------------------------------------------
   * HAS BUILD SCRIPT
   * ----------------------------------------------------- */

  hasBuildScript(packageJson) {
    return (
      this.getBuildScript(
        packageJson
      ) !== null
    );
  }

  /* -------------------------------------------------------
   * BUILD COMMAND
   * ----------------------------------------------------- */

  buildCommand(
    projectPath,
    packageManager
  ) {
    const supported =
      projectDeploymentConfig
        .dependencies
        .supportedPackageManagers;

    if (
      !supported.includes(
        packageManager
      )
    ) {
      return null;
    }

    const scriptName =
      projectDeploymentConfig
        .build
        .scriptName;

    const timeoutSeconds = Math.max(
      1,
      Math.ceil(
        projectDeploymentConfig
          .build
          .commandTimeoutMs / 1000
      )
    );

    const pathArgument =
      this.escapeShellArgument(
        projectPath
      );

    return [
      "cd",
      pathArgument,
      "&&",
      "timeout",
      `${timeoutSeconds}s`,
      this.escapeShellArgument(
        packageManager
      ),
      this.escapeShellArgument("run"),
      this.escapeShellArgument(
        scriptName
      ),
    ].join(" ");
  }

  /* -------------------------------------------------------
   * EXECUTE BUILD
   * ----------------------------------------------------- */

  async executeBuild(
    server,
    projectPath,
    packageManager
  ) {
    const command =
      this.buildCommand(
        projectPath,
        packageManager
      );

    if (!command) {
      return {
        success: false,

        exitCode: null,

        stdout: "",

        stderr: "",

        command: null,

        timedOut: false,
      };
    }

    try {
      const result =
        await sshManager.execute(
          server,
          command
        );

      const success =
        result?.success === true;

      const exitCode =
        Number.isInteger(
          result?.exitCode
        )
          ? result.exitCode
          : Number.isInteger(
              result?.code
            )
            ? result.code
            : success
              ? 0
              : null;

      const timedOut =
        exitCode === 124;

      return {
        success,

        exitCode,

        stdout:
          this.limitOutput(
            result?.stdout
          ),

        stderr:
          this.limitOutput(
            result?.stderr
          ),

        command,

        timedOut,
      };
    } catch {
      return {
        success: false,

        exitCode: null,

        stdout: "",

        stderr: "",

        command,

        timedOut: false,
      };
    }
  }
}

export default new BuildManager();