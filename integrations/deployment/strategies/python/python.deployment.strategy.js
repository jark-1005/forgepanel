import pythonPackageManager from "../../package-manager/python/python-package.manager.js";

/* -------------------------------------------------------
 * PYTHON DEPLOYMENT STRATEGY
 * ----------------------------------------------------- */

class PythonDeploymentStrategy {
  /* -------------------------------------------------------
   * GET NAME
   * ----------------------------------------------------- */

  getName() {
    return "python";
  }

  /* -------------------------------------------------------
   * DETECT
   * ----------------------------------------------------- */

  async detect(context) {
    return context.fileExists(
      "requirements.txt"
    );
  }

  /* -------------------------------------------------------
   * INSPECT
   * ----------------------------------------------------- */

  async inspect(context) {
    const detection =
      await pythonPackageManager
        .detectPackageManager(
          context
        );

   const toolchainResolution =
  await pythonPackageManager
    .resolvePythonToolchain(
      context
    );

const selectedToolchain =
  toolchainResolution
    .selected;
    return {
      strategy:
        this.getName(),

      runtime:
        "python",

      packageManager:
        detection?.detected === true &&
        detection?.ambiguous !== true
          ? detection.packageManager
          : null,

      manifest:
        detection?.detected === true &&
        detection?.ambiguous !== true
          ? detection.manifest
          : null,

      toolchain: {
  detected:
    toolchainResolution
      .detected,

  executable:
    selectedToolchain
      ?.executable ?? null,

  version:
    selectedToolchain
      ?.version ?? null,

  deploymentCapable:
    selectedToolchain
      ?.deploymentCapable ??
    false,
},

      virtualEnvironment:
        ".venv",

      build: {
        supported: false,

        required: false,

        script: null,
      },
    };
  }

  /* -------------------------------------------------------
   * INSTALL DEPENDENCIES
   * ----------------------------------------------------- */

  async installDependencies(
    context
  ) {
    return pythonPackageManager
      .installDependencies(
        context
      );
  }

  /* -------------------------------------------------------
   * BUILD
   * ----------------------------------------------------- */

  async build(context) {
    return {
      success: true,

      skipped: true,

      strategy:
        this.getName(),

      runtime:
        "python",

      reason:
        "Python project does not require a deployment build step.",

      build: {
        supported: false,

        required: false,

        script: null,
      },
    };
  }
}

export {
  PythonDeploymentStrategy,
};

export default new PythonDeploymentStrategy();