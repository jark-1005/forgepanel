import packageManagerManager from "../../../package-manager/package-manager.manager.js";

import buildManager from "../../../build/build.manager.js";

import {
  DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES,
} from "../../../../modules/projects/constants/project-deployment.constants.js";

/* -------------------------------------------------------
 * NODE DEPLOYMENT STRATEGY
 * ----------------------------------------------------- */

class NodeDeploymentStrategy {
  /* -------------------------------------------------------
   * GET NAME
   * ----------------------------------------------------- */

  getName() {
    return "node";
  }

  /* -------------------------------------------------------
   * CREATE STRATEGY ERROR
   * ----------------------------------------------------- */

  createError(
    code,
    message,
    details = null
  ) {
    const error =
      new Error(message);

    error.code = code;

    if (details !== null) {
      error.details = details;
    }

    return error;
  }

  /* -------------------------------------------------------
   * DETECT
   * ----------------------------------------------------- */

  async detect(context) {
    return context.fileExists(
      "package.json"
    );
  }

  /* -------------------------------------------------------
   * DETECT PACKAGE MANAGER
   * ----------------------------------------------------- */

  async detectPackageManager(
    context
  ) {
    const detection =
      await packageManagerManager
        .detectPackageManager(
          context.server,
          context.projectPath
        );

    if (
      detection?.detected !== true
    ) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_NOT_DETECTED,
        "Node package manager could not be detected."
      );
    }

    if (
      detection?.ambiguous === true
    ) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_AMBIGUOUS,
        "Multiple Node package manager lockfiles were detected.",
        {
          lockfiles:
            detection.lockfiles ?? [],
        }
      );
    }

    return detection;
  }

  /* -------------------------------------------------------
   * VERIFY PACKAGE MANAGER
   * ----------------------------------------------------- */

  async verifyPackageManager(
    context,
    packageManager
  ) {
    const binaryAvailable =
      await packageManagerManager
        .isBinaryAvailable(
          context.server,
          packageManager
        );

    if (!binaryAvailable) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_TOOL_UNAVAILABLE,
        "Required Node package manager is not available on the server.",
        {
          packageManager,
        }
      );
    }

    const packageManagerVersion =
      await packageManagerManager
        .getPackageManagerVersion(
          context.server,
          packageManager
        );

    return {
      packageManager,
      packageManagerVersion,
    };
  }

  /* -------------------------------------------------------
   * READ PACKAGE JSON
   * ----------------------------------------------------- */

  async readPackageJson(context) {
    const packageJsonExists =
      await context.fileExists(
        "package.json"
      );

    if (!packageJsonExists) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .BUILD_MANIFEST_MISSING,
        "Node package.json was not found."
      );
    }

    const packageJsonResult =
      await context.readFile(
        "package.json"
      );

    if (
      packageJsonResult.success !==
      true
    ) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .BUILD_MANIFEST_INVALID,
        "Node package.json could not be read."
      );
    }

    try {
      return JSON.parse(
        packageJsonResult.content
      );
    } catch {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .BUILD_MANIFEST_INVALID,
        "Node package.json is invalid."
      );
    }
  }

  /* -------------------------------------------------------
   * INSPECT
   * ----------------------------------------------------- */

  async inspect(context) {
    const packageJson =
      await this.readPackageJson(
        context
      );

    const detection =
      await packageManagerManager
        .detectPackageManager(
          context.server,
          context.projectPath
        );

    const packageManager =
      detection?.detected === true &&
      detection?.ambiguous !== true
        ? detection.packageManager
        : null;

    const lockfile =
      detection?.detected === true &&
      detection?.ambiguous !== true
        ? detection.lockfile
        : null;

    const buildScript =
      buildManager.getBuildScript(
        packageJson
      );

    return {
      strategy:
        this.getName(),

      runtime:
        "node",

      packageManager,

      lockfile,

      build: {
        supported:
          Boolean(buildScript),

        script:
          buildScript ?? null,
      },
    };
  }

  /* -------------------------------------------------------
   * INSTALL DEPENDENCIES
   * ----------------------------------------------------- */

  async installDependencies(
    context
  ) {
    const detection =
      await this.detectPackageManager(
        context
      );

    const packageManager =
      detection.packageManager;

    const lockfile =
      detection.lockfile;

    const {
      packageManagerVersion,
    } = await this.verifyPackageManager(
      context,
      packageManager
    );

    const installResult =
      await packageManagerManager
        .installDependencies(
          context.server,
          context.projectPath,
          packageManager
        );

    if (
      installResult.success !== true
    ) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_INSTALL_FAILED,
        "Node dependency installation failed.",
        {
          packageManager,

          lockfile,

          exitCode:
            installResult.exitCode,

          stdout:
            installResult.stdout,

          stderr:
            installResult.stderr,
        }
      );
    }

    return {
      installed: true,

      packageManager,

      packageManagerVersion,

      lockfile,

      exitCode:
        installResult.exitCode,

      stdout:
        String(
          installResult.stdout ?? ""
        ),

      stderr:
        String(
          installResult.stderr ?? ""
        ),
    };
  }

  /* -------------------------------------------------------
   * BUILD
   * ----------------------------------------------------- */

  async build(context) {
    const detection =
      await this.detectPackageManager(
        context
      );

    const packageManager =
      detection.packageManager;

    await this.verifyPackageManager(
      context,
      packageManager
    );

    const packageJson =
      await this.readPackageJson(
        context
      );

    const buildScript =
      buildManager.getBuildScript(
        packageJson
      );

    if (!buildScript) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .BUILD_SCRIPT_MISSING,
        "Node project does not contain a build script."
      );
    }

    const buildResult =
      await buildManager.executeBuild(
        context.server,
        context.projectPath,
        packageManager
      );

    if (
      buildResult.success !== true
    ) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .BUILD_FAILED,
        "Node project build failed.",
        {
          packageManager,

          buildScript,

          command:
            buildResult.command,

          exitCode:
            buildResult.exitCode,

          stdout:
            buildResult.stdout,

          stderr:
            buildResult.stderr,

          timedOut:
            buildResult.timedOut,
        }
      );
    }

    return {
      built: true,

      packageManager,

      buildScript,

      command:
        buildResult.command,

      exitCode:
        buildResult.exitCode,

      stdout:
        String(
          buildResult.stdout ?? ""
        ),

      stderr:
        String(
          buildResult.stderr ?? ""
        ),

      timedOut:
        buildResult.timedOut,
    };
  }
}

export {
  NodeDeploymentStrategy,
};

export default new NodeDeploymentStrategy();