import sshManager from "../ssh/ssh.manager.js";

import projectDeploymentConfig from "../../modules/projects/config/project-deployment.config.js";

/* -------------------------------------------------------
 * PACKAGE MANAGER
 * ----------------------------------------------------- */

class PackageManagerManager {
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
   * DETECT PACKAGE MANAGER
   * ----------------------------------------------------- */

  async detectPackageManager(
    server,
    projectPath
  ) {
    const lockfiles =
      projectDeploymentConfig
        .dependencies
        .lockfiles;

    const detectionResults =
      await Promise.all(
        Object.entries(lockfiles).map(
          async ([
            packageManager,
            lockfile,
          ]) => ({
            packageManager,

            lockfile,

            exists:
              await this.fileExists(
                server,
                projectPath,
                lockfile
              ),
          })
        )
      );

    const detected =
      detectionResults.filter(
        (item) =>
          item.exists === true
      );

    if (detected.length === 0) {
      return {
        detected: false,

        ambiguous: false,

        packageManager: null,

        lockfile: null,

        detectedLockfiles: [],
      };
    }

    if (detected.length > 1) {
      return {
        detected: true,

        ambiguous: true,

        packageManager: null,

        lockfile: null,

        detectedLockfiles:
          detected.map(
            (item) => item.lockfile
          ),
      };
    }

    return {
      detected: true,

      ambiguous: false,

      packageManager:
        detected[0].packageManager,

      lockfile:
        detected[0].lockfile,

      detectedLockfiles: [
        detected[0].lockfile,
      ],
    };
  }

  /* -------------------------------------------------------
   * PACKAGE MANAGER BINARY AVAILABLE
   * ----------------------------------------------------- */

  async isBinaryAvailable(
    server,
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
      return false;
    }

    const command = [
      "command",
      "-v",
      this.escapeShellArgument(
        packageManager
      ),
      ">/dev/null",
      "2>&1",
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
   * GET PACKAGE MANAGER VERSION
   * ----------------------------------------------------- */

  async getPackageManagerVersion(
    server,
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

    try {
      const result =
        await sshManager.execute(
          server,
          [
            this.escapeShellArgument(
              packageManager
            ),
            "--version",
          ].join(" ")
        );

      if (result?.success !== true) {
        return null;
      }

      const version =
        this.normalizeOutput(
          result.stdout
        );

      return version || null;
    } catch {
      return null;
    }
  }

  /* -------------------------------------------------------
   * BUILD INSTALL COMMAND
   * ----------------------------------------------------- */

  buildInstallCommand(
    projectPath,
    packageManager
  ) {
    const installCommands =
      projectDeploymentConfig
        .dependencies
        .installCommands;

    const installArguments =
      installCommands[
        packageManager
      ];

    if (
      !Array.isArray(
        installArguments
      ) ||
      installArguments.length === 0
    ) {
      return null;
    }

    const timeoutSeconds = Math.max(
      1,
      Math.ceil(
        projectDeploymentConfig
          .dependencies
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
      ...installArguments.map(
        (argument) =>
          this.escapeShellArgument(
            argument
          )
      ),
    ].join(" ");
  }

  /* -------------------------------------------------------
   * INSTALL DEPENDENCIES
   * ----------------------------------------------------- */

  /* -------------------------------------------------------
   * INSTALL DEPENDENCIES
   * ----------------------------------------------------- */

  async installDependencies(
    server,
    projectPath,
    packageManager
  ) {
    const command =
      this.buildInstallCommand(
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

      return {
        success,

        exitCode,

        stdout:
          this.normalizeOutput(
            result?.stdout
          ),

        stderr:
          this.normalizeOutput(
            result?.stderr
          ),

        command,
      };
    } catch {
      return {
        success: false,

        exitCode: null,

        stdout: "",

        stderr: "",

        command,
      };
    }
  }
}

export default new PackageManagerManager();