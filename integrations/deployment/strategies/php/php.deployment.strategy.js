import sshManager from "../../../ssh/ssh.manager.js";

import {
  DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES,
} from "../../../../modules/projects/constants/project-deployment.constants.js";

/* -------------------------------------------------------
 * PHP DEPLOYMENT STRATEGY
 * ----------------------------------------------------- */

class PhpDeploymentStrategy {
  /* -------------------------------------------------------
   * GET NAME
   * ----------------------------------------------------- */

  getName() {
    return "php";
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
      new Error(
        message
      );

    error.code =
      code;

    if (
      details !== null
    ) {
      error.details =
        details;
    }

    return error;
  }

  /* -------------------------------------------------------
   * NORMALIZE EXECUTION RESULT
   * ----------------------------------------------------- */

  normalizeExecutionResult(
    result
  ) {
    return {
      success:
        result?.success === true ||
        result?.exitCode === 0,

      exitCode:
        Number.isInteger(
          result?.exitCode
        )
          ? result.exitCode
          : result?.success === true
            ? 0
            : 1,

      stdout:
        String(
          result?.stdout ?? ""
        ),

      stderr:
        String(
          result?.stderr ?? ""
        ),

      timedOut:
        result?.timedOut ===
        true,
    };
  }

  /* -------------------------------------------------------
   * QUOTE SHELL VALUE
   * ----------------------------------------------------- */

  quoteShellValue(
    value
  ) {
    return (
      "'" +
      String(
        value
      ).replaceAll(
        "'",
        "'\"'\"'"
      ) +
      "'"
    );
  }

  /* -------------------------------------------------------
   * EXECUTE COMMAND
   * ----------------------------------------------------- */

  async executeCommand(
    context,
    command
  ) {
    let result;

    try {
      result =
        await sshManager
          .executeStream(
            context.server,
            command
          );
    } catch (error) {
      return this
        .normalizeExecutionResult(
          error
        );
    }

    return this
      .normalizeExecutionResult(
        result
      );
  }

  /* -------------------------------------------------------
   * DETECT
   * ----------------------------------------------------- */

  async detect(context) {
    return context.fileExists(
      "composer.json"
    );
  }

  /* -------------------------------------------------------
   * READ COMPOSER JSON
   * ----------------------------------------------------- */

  async readComposerJson(
    context
  ) {
    const composerJsonExists =
      await context.fileExists(
        "composer.json"
      );

    if (
      !composerJsonExists
    ) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .BUILD_MANIFEST_MISSING,
        "PHP composer.json was not found."
      );
    }

    const composerJsonResult =
      await context.readFile(
        "composer.json"
      );

    if (
      composerJsonResult?.success !==
      true
    ) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .BUILD_MANIFEST_INVALID,
        "PHP composer.json could not be read."
      );
    }

    try {
      return JSON.parse(
        composerJsonResult.content
      );
    } catch {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .BUILD_MANIFEST_INVALID,
        "PHP composer.json is invalid."
      );
    }
  }

  /* -------------------------------------------------------
   * RESOLVE PHP TOOLCHAIN
   * ----------------------------------------------------- */

  async resolvePhpToolchain(
    context
  ) {
    const phpResult =
      await this.executeCommand(
        context,
        [
          "php",
          "-r",
          this.quoteShellValue(
            "echo PHP_VERSION;"
          ),
        ].join(
          " "
        )
      );

    return {
      detected:
        phpResult.success ===
        true,

      executable:
        phpResult.success ===
        true
          ? "php"
          : null,

      version:
        phpResult.success ===
        true
          ? phpResult.stdout
              .trim() ||
            null
          : null,

      deploymentCapable:
        phpResult.success ===
        true,
    };
  }

  /* -------------------------------------------------------
   * RESOLVE COMPOSER TOOLCHAIN
   * ----------------------------------------------------- */

  async resolveComposerToolchain(
    context
  ) {
    const composerResult =
      await this.executeCommand(
        context,
        "composer --version --no-ansi"
      );

    return {
      detected:
        composerResult.success ===
        true,

      executable:
        composerResult.success ===
        true
          ? "composer"
          : null,

      version:
        composerResult.success ===
        true
          ? composerResult.stdout
              .trim() ||
            composerResult.stderr
              .trim() ||
            null
          : null,

      deploymentCapable:
        composerResult.success ===
        true,
    };
  }

  /* -------------------------------------------------------
   * INSPECT
   * ----------------------------------------------------- */

  async inspect(context) {
    const composerJson =
      await this.readComposerJson(
        context
      );

    const [
      phpToolchain,
      composerToolchain,
      composerLockExists,
    ] = await Promise.all([
      this.resolvePhpToolchain(
        context
      ),

      this.resolveComposerToolchain(
        context
      ),

      context.fileExists(
        "composer.lock"
      ),
    ]);

    return {
      strategy:
        this.getName(),

      runtime:
        "php",

      packageManager:
        "composer",

      manifest:
        "composer.json",

      lockfile:
        composerLockExists
          ? "composer.lock"
          : null,

      package:
        {
          name:
            typeof composerJson?.name ===
            "string"
              ? composerJson.name
              : null,

          type:
            typeof composerJson?.type ===
            "string"
              ? composerJson.type
              : null,
        },

      toolchain: {
        php:
          phpToolchain,

        composer:
          composerToolchain,
      },

      build: {
        supported:
          false,

        required:
          false,

        script:
          null,
      },
    };
  }

  /* -------------------------------------------------------
   * INSTALL DEPENDENCIES
   * ----------------------------------------------------- */

  async installDependencies(
    context
  ) {
    const composerJsonExists =
      await context.fileExists(
        "composer.json"
      );

    if (
      !composerJsonExists
    ) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_NOT_DETECTED,
        "PHP Composer manifest could not be detected."
      );
    }

    await this.readComposerJson(
      context
    );

    const composerToolchain =
      await this
        .resolveComposerToolchain(
          context
        );

    if (
      composerToolchain
        .deploymentCapable !==
      true
    ) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_TOOL_UNAVAILABLE,
        "Composer is not available on the server.",
        {
          packageManager:
            "composer",
        }
      );
    }

    const composerLockExists =
      await context.fileExists(
        "composer.lock"
      );

    const projectPath =
      this.quoteShellValue(
        context.projectPath
      );

    const command =
      [
        "cd",
        projectPath,
        "&&",
        "composer",
        "install",
        "--no-interaction",
        "--no-ansi",
        "--no-dev",
        "--prefer-dist",
        "--optimize-autoloader",
      ].join(
        " "
      );

    const installResult =
      await this.executeCommand(
        context,
        command
      );

    if (
      installResult.success !==
      true
    ) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_INSTALL_FAILED,
        "PHP Composer dependency installation failed.",
        {
          packageManager:
            "composer",

          manifest:
            "composer.json",

          lockfile:
            composerLockExists
              ? "composer.lock"
              : null,

          command,

          exitCode:
            installResult.exitCode,

          stdout:
            installResult.stdout,

          stderr:
            installResult.stderr,

          timedOut:
            installResult.timedOut,
        }
      );
    }

    return {
      installed:
        true,

      strategy:
        this.getName(),

      runtime:
        "php",

      packageManager:
        "composer",

      packageManagerVersion:
        composerToolchain.version,

      manifest:
        "composer.json",

      lockfile:
        composerLockExists
          ? "composer.lock"
          : null,

      command,

      exitCode:
        installResult.exitCode,

      stdout:
        installResult.stdout,

      stderr:
        installResult.stderr,

      timedOut:
        installResult.timedOut,
    };
  }

  /* -------------------------------------------------------
   * BUILD
   * ----------------------------------------------------- */

  async build(context) {
    return {
      success:
        true,

      skipped:
        true,

      strategy:
        this.getName(),

      runtime:
        "php",

      reason:
        "PHP Composer project does not require a generic deployment build step.",

      build: {
        supported:
          false,

        required:
          false,

        script:
          null,
      },
    };
  }
}

export {
  PhpDeploymentStrategy,
};

export default new PhpDeploymentStrategy();
