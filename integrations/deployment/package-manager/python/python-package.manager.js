import {
  DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES,
} from "../../../../modules/projects/constants/project-deployment.constants.js";

import pythonToolchainManager from "../../toolchain/python/python-toolchain.manager.js";

/* -------------------------------------------------------
 * PYTHON PACKAGE MANAGER
 * ----------------------------------------------------- */

class PythonPackageManager {
  /* -------------------------------------------------------
   * GET SUPPORTED MANIFESTS
   * ----------------------------------------------------- */

  getSupportedManifests() {
    return [
      {
        packageManager:
          "pip",

        manifest:
          "requirements.txt",
      },
    ];
  }

  /* -------------------------------------------------------
   * DETECT PACKAGE MANAGER
   * ----------------------------------------------------- */

  async detectPackageManager(
    context
  ) {
    const manifests =
      this.getSupportedManifests();

    const results =
      await Promise.all(
        manifests.map(
          async (definition) => ({
            ...definition,

            detected:
              await context.fileExists(
                definition.manifest
              ),
          })
        )
      );

    const detected =
      results.filter(
        (result) =>
          result.detected === true
      );

    if (detected.length === 0) {
      return {
        detected: false,

        ambiguous: false,

        packageManager: null,

        manifest: null,
      };
    }

    if (detected.length > 1) {
      return {
        detected: true,

        ambiguous: true,

        packageManager: null,

        manifest: null,

        manifests:
          detected.map(
            (result) =>
              result.manifest
          ),
      };
    }

    return {
      detected: true,

      ambiguous: false,

      packageManager:
        detected[0]
          .packageManager,

      manifest:
        detected[0]
          .manifest,
    };
  }

  /* -------------------------------------------------------
   * DISCOVER PYTHON TOOLCHAINS
   * ----------------------------------------------------- */

  async discoverToolchains(
    context
  ) {
    return pythonToolchainManager
      .discover(
        context
      );
  }

  /* -------------------------------------------------------
   * RESOLVE PYTHON TOOLCHAIN
   * ----------------------------------------------------- */

  async resolvePythonToolchain(
    context
  ) {
    return pythonToolchainManager
      .resolveDeploymentToolchain(
        context
      );
  }

  /* -------------------------------------------------------
   * CREATE ERROR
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

    if (details !== null) {
      error.details =
        details;
    }

    return error;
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

    if (
      detection.detected !== true
    ) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_NOT_DETECTED,

        "Project does not contain a supported Python dependency manifest."
      );
    }

    if (
      detection.ambiguous === true
    ) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_AMBIGUOUS,

        "Project contains multiple supported Python dependency manifests.",

        {
          manifests:
            detection.manifests,
        }
      );
    }

    const toolchainResolution =
      await this.resolvePythonToolchain(
        context
      );

    if (
      toolchainResolution
        .detected !== true ||
      !toolchainResolution.selected
    ) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_TOOL_UNAVAILABLE,

        "Required Python deployment toolchain is not available on the server.",

        {
          toolchains:
            toolchainResolution
              .toolchains,
        }
      );
    }

    const toolchain =
      toolchainResolution.selected;

    const pythonExecutable =
      toolchain.executable;

    const projectPath =
      context.shellEscape(
        context.projectPath
      );

    const virtualEnvironmentPath =
      context.resolvePath(
        ".venv"
      );

    const escapedVirtualEnvironmentPath =
      context.shellEscape(
        virtualEnvironmentPath
      );

    const requirementsPath =
      context.resolvePath(
        detection.manifest
      );

    const escapedRequirementsPath =
      context.shellEscape(
        requirementsPath
      );

    const escapedPythonExecutable =
      context.shellEscape(
        pythonExecutable
      );

    const command = [
      "set -e",
      `cd ${projectPath}`,
      `${escapedPythonExecutable} -m venv ${escapedVirtualEnvironmentPath}`,
      `${escapedVirtualEnvironmentPath}/bin/python -m pip install --disable-pip-version-check -r ${escapedRequirementsPath}`,
    ].join(" && ");

    const result =
      await context.execute(
        command
      );

    if (
      result?.success !== true
    ) {
      throw this.createError(
        DEPLOYMENT_STRATEGY_EXECUTION_ERROR_CODES
          .DEPENDENCY_INSTALL_FAILED,

        "Project dependency installation failed.",

        {
          packageManager:
            detection.packageManager,

          manifest:
            detection.manifest,

          toolchain: {
            executable:
              toolchain.executable,

            version:
              toolchain.version,
          },

          virtualEnvironment:
            ".venv",

          exitCode:
            result?.exitCode ?? null,

          stdout:
            String(
              result?.stdout ?? ""
            ),

          stderr:
            String(
              result?.stderr ?? ""
            ),
        }
      );
    }

    return {
      success: true,

      packageManager:
        detection.packageManager,

      manifest:
        detection.manifest,

      toolchain: {
        executable:
          toolchain.executable,

        version:
          toolchain.version,
      },

      virtualEnvironment:
        ".venv",

      command,

      stdout:
        String(
          result?.stdout ?? ""
        ),

      stderr:
        String(
          result?.stderr ?? ""
        ),

      exitCode:
        result?.exitCode ?? null,
    };
  }
}

export {
  PythonPackageManager,
};

export default new PythonPackageManager();