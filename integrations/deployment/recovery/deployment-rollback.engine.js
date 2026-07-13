import sshPool from "../../ssh/ssh.pool.js";

import deploymentLogService from "../../../modules/deployments/services/deployment-log.service.js";

import deploymentEngine from "../../../modules/deployments/engine/deployment.engine.js";

import DeploymentRollbackExecution from "./deployment-rollback.execution.js";

/* -------------------------------------------------------
 * DEPLOYMENT ROLLBACK ENGINE
 * ----------------------------------------------------- */

class DeploymentRollbackEngine {
  /* -------------------------------------------------------
   * EXECUTE ROLLBACK
   * ----------------------------------------------------- */

  async execute(
    project,
    server,
    deployment,
    backup,
    previousDeployment
  ) {
    const ssh =
      await sshPool.get(
        server
      );

    const results = [];

    const execution =
      new DeploymentRollbackExecution();

    execution.start();

    const deploymentPath =
      deployment.deployedPath;

    const temporaryPath =
      `${deploymentPath}.rollback-${deployment._id}`;

    const previousPath =
      `${deploymentPath}.previous-${deployment._id}`;

    let directorySwapped =
      false;

    try {
      await deploymentLogService.info(
        deployment._id,
        project._id,
        server._id,
        `Rollback deployment #${deployment.deploymentNumber} started.`
      );

      /*
      -------------------------------------------------------
      VALIDATE
      -------------------------------------------------------
      */

      await this.executeStep(
        execution,
        "VALIDATE",
        async () => {
          this.validateRollback(
            deployment,
            backup,
            previousDeployment
          );

          return {
            valid:
              true,
          };
        }
      );

      /*
      -------------------------------------------------------
      VERIFY BACKUP CHECKSUM
      -------------------------------------------------------
      */

      await this.executeStep(
        execution,
        "VERIFY_BACKUP",
        () =>
          this.verifyBackupChecksum(
            ssh,
            project,
            server,
            deployment,
            backup,
            results
          )
      );

      /*
      -------------------------------------------------------
      PREPARE TEMPORARY RELEASE
      -------------------------------------------------------
      */

      await this.executeStep(
        execution,
        "PREPARE_RELEASE",
        () =>
          this.prepareTemporaryDirectory(
            ssh,
            project,
            server,
            deployment,
            temporaryPath,
            results
          )
      );

      /*
      -------------------------------------------------------
      EXTRACT RELEASE
      -------------------------------------------------------
      */

      await this.executeStep(
        execution,
        "EXTRACT_RELEASE",
        () =>
          this.extractBackup(
            ssh,
            project,
            server,
            deployment,
            backup,
            temporaryPath,
            results
          )
      );

      /*
      -------------------------------------------------------
      VALIDATE RELEASE
      -------------------------------------------------------
      */

      await this.executeStep(
        execution,
        "VALIDATE_RELEASE",
        () =>
          this.validateExtractedBackup(
            ssh,
            project,
            server,
            deployment,
            temporaryPath,
            results
          )
      );

      /*
      -------------------------------------------------------
      STOP CURRENT RUNTIME
      -------------------------------------------------------
      */

      await this.executeStep(
        execution,
        "STOP_RUNTIME",
        () =>
          this.stopProcess(
            ssh,
            project,
            server,
            deployment,
            results
          )
      );

      /*
      -------------------------------------------------------
      SWAP RELEASE
      -------------------------------------------------------
      */

      await this.executeStep(
        execution,
        "SWAP_RELEASE",
        () =>
          this.swapDirectories(
            ssh,
            project,
            server,
            deployment,
            temporaryPath,
            previousPath,
            results
          )
      );

      directorySwapped =
        true;

      /*
      -------------------------------------------------------
      START RESTORED RUNTIME
      -------------------------------------------------------
      */

      await this.executeStep(
        execution,
        "START_RUNTIME",
        () =>
          this.startProcess(
            ssh,
            project,
            server,
            deployment,
            results
          )
      );

      /*
      -------------------------------------------------------
      HEALTH CHECK
      -------------------------------------------------------
      */

      await deploymentLogService.info(
        deployment._id,
        project._id,
        server._id,
        "Verifying restored application health."
      );

      await this.executeStep(
        execution,
        "HEALTH_CHECK",
        () =>
          deploymentEngine.healthCheck(
            ssh,
            project,
            server,
            deployment,
            results
          )
      );

      /*
      -------------------------------------------------------
      CLEAN PREVIOUS RELEASE
      -------------------------------------------------------
      */

      await this.executeStep(
        execution,
        "CLEANUP",
        () =>
          this.cleanupPreviousDirectory(
            ssh,
            project,
            server,
            deployment,
            previousPath,
            results
          )
      );

      /*
      -------------------------------------------------------
      ROLLBACK SUCCESS
      -------------------------------------------------------
      */

      await deploymentLogService.success(
        deployment._id,
        project._id,
        server._id,
        `Rollback deployment #${deployment.deploymentNumber} restored and verified successfully.`
      );

      execution.markSuccess();

      return execution;
    } catch (error) {
      const rollbackError =
        error;

      if (
        execution.status ===
        "running"
      ) {
        execution.markFailed();
      }

      let recoveryError =
        null;

      /*
      -------------------------------------------------------
      START RECOVERY AFTER RELEASE SWAP
      -------------------------------------------------------
      */

      if (
        directorySwapped
      ) {
       execution.markRecoveryAttempted();

        deployment.recoveryAttempted =
          true;

        deployment.recoverySuccessful =
          false;

        deployment.recoveryErrorMessage =
          "";
      }

      /*
      -------------------------------------------------------
      RESTORE PREVIOUS DEPLOYMENT
      -------------------------------------------------------
      */

      if (
        directorySwapped
      ) {
        try {
          await deploymentLogService.warning(
            deployment._id,
            project._id,
            server._id,
            "Rollback failed after the live directory was changed. Restoring the previous deployment."
          );

          /*
          -------------------------------------------------------
          STOP FAILED ROLLBACK RUNTIME
          -------------------------------------------------------
          */

          await this.stopProcess(
            ssh,
            project,
            server,
            deployment,
            results
          );

          /*
          -------------------------------------------------------
          RESTORE PREVIOUS DIRECTORY
          -------------------------------------------------------
          */

          await this.restorePreviousDirectory(
            ssh,
            project,
            server,
            deployment,
            previousPath,
            results
          );

          /*
          -------------------------------------------------------
          RESTART PREVIOUS APPLICATION
          -------------------------------------------------------
          */

          await this.startProcess(
            ssh,
            project,
            server,
            previousDeployment,
            results
          );

          /*
          -------------------------------------------------------
          VERIFY PREVIOUS APPLICATION HEALTH
          -------------------------------------------------------
          */

          await deploymentLogService.info(
            deployment._id,
            project._id,
            server._id,
            "Verifying recovered previous application health."
          );

          await deploymentEngine.healthCheck(
            ssh,
            project,
            server,
            previousDeployment,
            results
          );

          deployment.recoverySuccessful =
            true;

          deployment.recoveryErrorMessage =
            "";

          execution.markRecoverySuccess();

          await deploymentLogService.warning(
            deployment._id,
            project._id,
            server._id,
            "Rollback failed. Previous deployment was restored and verified successfully."
          );
        } catch (error) {
          recoveryError =
            error;

          deployment.recoverySuccessful =
            false;

          deployment.recoveryErrorMessage =
            error.message ||
            "Previous deployment recovery failed.";

          execution.markRecoveryFailed(
            error
          );

          await deploymentLogService.error(
            deployment._id,
            project._id,
            server._id,
            `Rollback recovery failed: ${error.message}`
          );
        }
      }

      /*
      -------------------------------------------------------
      LOG ORIGINAL ROLLBACK FAILURE
      -------------------------------------------------------
      */

      await deploymentLogService.error(
        deployment._id,
        project._id,
        server._id,
        rollbackError.message ||
          "Rollback failed."
      );

      /*
      -------------------------------------------------------
      RECOVERY ALSO FAILED
      -------------------------------------------------------
      */

      if (
        recoveryError
      ) {
        const combinedError =
          new Error(
            `Rollback failed: ${rollbackError.message}. Previous deployment recovery also failed: ${recoveryError.message}`
          );

        combinedError.rollbackError =
          rollbackError;

        combinedError.recoveryError =
          recoveryError;

        combinedError.recoveryFailed =
          true;

        combinedError.rollbackExecution =
          execution.result();

        throw combinedError;
      }

      /*
      -------------------------------------------------------
      THROW ORIGINAL ROLLBACK FAILURE
      -------------------------------------------------------
      */

      rollbackError.rollbackExecution =
        execution.result();

      throw rollbackError;
    } finally {
      /*
      -------------------------------------------------------
      CLEAN TEMPORARY DIRECTORY
      -------------------------------------------------------
      */

      try {
        await this.cleanupTemporaryDirectory(
          ssh,
          project,
          server,
          deployment,
          temporaryPath,
          results
        );
      } catch (cleanupError) {
        console.error(
          `Failed to clean rollback temporary directory ${temporaryPath}:`,
          cleanupError
        );
      }

      sshPool.release(
        server._id
      );
    }
  }

  /* -------------------------------------------------------
   * EXECUTE ROLLBACK STEP
   * ----------------------------------------------------- */

  async executeStep(
    execution,
    name,
    handler
  ) {
    const startedAt =
      new Date();

    try {
      const result =
        await handler();

      const finishedAt =
        new Date();

      execution.addStep({
        name,

        status:
          "success",

        startedAt,

        finishedAt,

        durationMs:
          finishedAt.getTime() -
          startedAt.getTime(),

        result,
      });

      return result;
    } catch (error) {
      const finishedAt =
        new Date();

      execution.addStep({
        name,

        status:
          "failed",

        startedAt,

        finishedAt,

        durationMs:
          finishedAt.getTime() -
          startedAt.getTime(),

        error:
          execution.serializeError(
            error
          ),
      });

      throw error;
    }
  }

  /* -------------------------------------------------------
   * VALIDATE ROLLBACK
   * ----------------------------------------------------- */

  validateRollback(
    deployment,
    backup,
    previousDeployment
  ) {
    if (
      !backup
    ) {
      throw new Error(
        "Rollback backup was not found."
      );
    }

    if (
      backup.status !==
      "completed"
    ) {
      throw new Error(
        "Rollback backup is not completed."
      );
    }

    if (
      !backup.path ||
      !backup.filename
    ) {
      throw new Error(
        "Rollback backup path is invalid."
      );
    }

    if (
      !backup.checksum ||
      !backup.checksum.trim()
    ) {
      throw new Error(
        "Rollback backup checksum is missing."
      );
    }

    if (
      !deployment.deployedPath ||
      !deployment.deployedPath.trim()
    ) {
      throw new Error(
        "Rollback deployment path is missing."
      );
    }

    if (
      !previousDeployment
    ) {
      throw new Error(
        "Previous live deployment snapshot is missing."
      );
    }

    const rollbackProjectId =
      deployment.project?._id ||
      deployment.project;

    const previousProjectId =
      previousDeployment.project?._id ||
      previousDeployment.project;

    if (
      !rollbackProjectId ||
      !previousProjectId ||
      previousProjectId.toString() !==
        rollbackProjectId.toString()
    ) {
      throw new Error(
        "Previous deployment does not belong to the rollback project."
      );
    }
  }

  /* -------------------------------------------------------
   * VERIFY BACKUP CHECKSUM
   * ----------------------------------------------------- */

  async verifyBackupChecksum(
    ssh,
    project,
    server,
    deployment,
    backup,
    results
  ) {
    const backupFile =
      this.getBackupFile(
        backup
      );

    const expectedChecksum =
      String(
        backup.checksum
      ).trim();

    const command = `
      test -f "${this.escapeDoubleQuoted(
        backupFile
      )}" &&
      printf '%s  %s\\n'
      '${this.escapeSingleQuoted(
        expectedChecksum
      )}'
      '${this.escapeSingleQuoted(
        backupFile
      )}'
      | sha256sum -c -
    `;

    const result =
      await this.runCommand(
        ssh,
        project,
        server,
        deployment,
        command,
        results,
        "rollback"
      );

    if (
      !result.stdout.includes(
        ": OK"
      )
    ) {
      throw new Error(
        "Rollback backup checksum verification failed."
      );
    }

    await deploymentLogService.success(
      deployment._id,
      project._id,
      server._id,
      "Rollback backup checksum verified successfully."
    );

    return result;
  }

  /* -------------------------------------------------------
   * PREPARE TEMPORARY DIRECTORY
   * ----------------------------------------------------- */

  async prepareTemporaryDirectory(
    ssh,
    project,
    server,
    deployment,
    temporaryPath,
    results
  ) {
    return this.runCommand(
      ssh,
      project,
      server,
      deployment,
      `
        rm -rf -- "${this.escapeDoubleQuoted(
          temporaryPath
        )}" &&
        mkdir -p "${this.escapeDoubleQuoted(
          temporaryPath
        )}"
      `,
      results,
      "rollback"
    );
  }

  /* -------------------------------------------------------
   * EXTRACT BACKUP
   * ----------------------------------------------------- */

  async extractBackup(
    ssh,
    project,
    server,
    deployment,
    backup,
    temporaryPath,
    results
  ) {
    const backupFile =
      this.getBackupFile(
        backup
      );

    return this.runCommand(
      ssh,
      project,
      server,
      deployment,
      `
        tar -xzf "${this.escapeDoubleQuoted(
          backupFile
        )}"
        -C "${this.escapeDoubleQuoted(
          temporaryPath
        )}"
      `,
      results,
      "rollback"
    );
  }

  /* -------------------------------------------------------
   * VALIDATE EXTRACTED BACKUP
   * ----------------------------------------------------- */

  async validateExtractedBackup(
    ssh,
    project,
    server,
    deployment,
    temporaryPath,
    results
  ) {
    await this.runCommand(
      ssh,
      project,
      server,
      deployment,
      `
        test -n "$(find "${this.escapeDoubleQuoted(
          temporaryPath
        )}" -mindepth 1 -maxdepth 1 -print -quit)"
      `,
      results,
      "rollback"
    );

    if (
      deployment.deploymentMethod ===
      "static"
    ) {
      const publishDirectory =
        deployment.publishDirectory ||
        "dist";

      await this.runCommand(
        ssh,
        project,
        server,
        deployment,
        `
          test -d "${this.escapeDoubleQuoted(
            temporaryPath
          )}/${this.escapeDoubleQuoted(
            publishDirectory
          )}"
        `,
        results,
        "rollback"
      );
    }

    return {
      valid:
        true,
    };
  }

  /* -------------------------------------------------------
   * STOP PROCESS
   * ----------------------------------------------------- */

  async stopProcess(
    ssh,
    project,
    server,
    deployment,
    results
  ) {
    if (
      deployment.deploymentMethod ===
      "static"
    ) {
      return {
        skipped:
          true,

        reason:
          "static-deployment",
      };
    }

    if (
      !deployment.processName ||
      !deployment.processName.trim()
    ) {
      throw new Error(
        "Rollback process name is missing."
      );
    }

    const processName =
      this.escapeDoubleQuoted(
        deployment.processName
      );

    return this.runCommandAllowFailure(
      ssh,
      project,
      server,
      deployment,
      `
        pm2 stop "${processName}"
      `,
      results,
      "rollback"
    );
  }

  /* -------------------------------------------------------
   * SWAP DIRECTORIES
   * ----------------------------------------------------- */

  async swapDirectories(
    ssh,
    project,
    server,
    deployment,
    temporaryPath,
    previousPath,
    results
  ) {
    const deploymentPath =
      this.escapeDoubleQuoted(
        deployment.deployedPath
      );

    const safeTemporaryPath =
      this.escapeDoubleQuoted(
        temporaryPath
      );

    const safePreviousPath =
      this.escapeDoubleQuoted(
        previousPath
      );

    return this.runCommand(
      ssh,
      project,
      server,
      deployment,
      `
        rm -rf -- "${safePreviousPath}" &&
        if [ -e "${deploymentPath}" ]; then
          mv "${deploymentPath}" "${safePreviousPath}";
        fi &&
        mv "${safeTemporaryPath}" "${deploymentPath}"
      `,
      results,
      "rollback"
    );
  }

  /* -------------------------------------------------------
   * RESTORE PREVIOUS DIRECTORY
   * ----------------------------------------------------- */

  async restorePreviousDirectory(
    ssh,
    project,
    server,
    deployment,
    previousPath,
    results
  ) {
    const deploymentPath =
      this.escapeDoubleQuoted(
        deployment.deployedPath
      );

    const safePreviousPath =
      this.escapeDoubleQuoted(
        previousPath
      );

    return this.runCommand(
      ssh,
      project,
      server,
      deployment,
      `
        test -e "${safePreviousPath}" &&
        rm -rf -- "${deploymentPath}" &&
        mv "${safePreviousPath}" "${deploymentPath}"
      `,
      results,
      "rollback"
    );
  }

  /* -------------------------------------------------------
   * START PROCESS
   * ----------------------------------------------------- */

  async startProcess(
    ssh,
    project,
    server,
    deployment,
    results
  ) {
    if (
      deployment.deploymentMethod ===
      "static"
    ) {
      const publishDirectory =
        deployment.publishDirectory ||
        "dist";

      return this.runCommand(
        ssh,
        project,
        server,
        deployment,
        `
          test -d "${this.escapeDoubleQuoted(
            deployment.deployedPath
          )}/${this.escapeDoubleQuoted(
            publishDirectory
          )}"
        `,
        results,
        "rollback"
      );
    }

    if (
      !deployment.processName ||
      !deployment.processName.trim()
    ) {
      throw new Error(
        "Rollback process name is missing."
      );
    }

    const processName =
      this.escapeDoubleQuoted(
        deployment.processName
      );

    return this.runCommand(
      ssh,
      project,
      server,
      deployment,
      `
        pm2 restart "${processName}"
        --update-env &&
        pm2 save
      `,
      results,
      "rollback"
    );
  }

  /* -------------------------------------------------------
   * CLEAN PREVIOUS DIRECTORY
   * ----------------------------------------------------- */

  async cleanupPreviousDirectory(
    ssh,
    project,
    server,
    deployment,
    previousPath,
    results
  ) {
    return this.runCommandAllowFailure(
      ssh,
      project,
      server,
      deployment,
      `
        rm -rf -- "${this.escapeDoubleQuoted(
          previousPath
        )}"
      `,
      results,
      "rollback"
    );
  }

  /* -------------------------------------------------------
   * CLEAN TEMPORARY DIRECTORY
   * ----------------------------------------------------- */

  async cleanupTemporaryDirectory(
    ssh,
    project,
    server,
    deployment,
    temporaryPath,
    results
  ) {
    return this.runCommandAllowFailure(
      ssh,
      project,
      server,
      deployment,
      `
        rm -rf -- "${this.escapeDoubleQuoted(
          temporaryPath
        )}"
      `,
      results,
      "rollback"
    );
  }

  /* -------------------------------------------------------
   * GET BACKUP FILE
   * ----------------------------------------------------- */

  getBackupFile(
    backup
  ) {
    const backupPath =
      String(
        backup.path
      ).replace(
        /\/+$/,
        ""
      );

    return `${backupPath}/${backup.filename}`;
  }

  /* -------------------------------------------------------
   * RUN COMMAND
   * ----------------------------------------------------- */

  async runCommand(
    ssh,
    project,
    server,
    deployment,
    command,
    results,
    step = "rollback"
  ) {
    const result =
      await this.runCommandAllowFailure(
        ssh,
        project,
        server,
        deployment,
        command,
        results,
        step
      );

    if (
      !result.success
    ) {
      throw new Error(
        result.stderr ||
          `Rollback command failed during ${step}.`
      );
    }

    return result;
  }

  /* -------------------------------------------------------
   * RUN COMMAND ALLOW FAILURE
   * ----------------------------------------------------- */

  async runCommandAllowFailure(
    ssh,
    project,
    server,
    deployment,
    command,
    results,
    step = "rollback"
  ) {
    const normalizedCommand =
      command
        .split("\n")
        .map(
          (line) =>
            line.trim()
        )
        .filter(
          Boolean
        )
        .join(
          " "
        );

    const result =
      await ssh.exec(
        normalizedCommand
      );

    await deploymentLogService.command(
      deployment._id,
      project._id,
      server._id,
      normalizedCommand,
      result,
      step
    );

    results.push({
      command:
        normalizedCommand,

      step,

      ...result,
    });

    return result;
  }

  /* -------------------------------------------------------
   * ESCAPE DOUBLE QUOTED VALUE
   * ----------------------------------------------------- */

  escapeDoubleQuoted(
    value
  ) {
    return String(
      value ??
      ""
    )
      .replace(
        /\\/g,
        "\\\\"
      )
      .replace(
        /"/g,
        '\\"'
      )
      .replace(
        /`/g,
        "\\`"
      )
      .replace(
        /\$/g,
        "\\$"
      );
  }

  /* -------------------------------------------------------
   * ESCAPE SINGLE QUOTED VALUE
   * ----------------------------------------------------- */

  escapeSingleQuoted(
    value
  ) {
    return String(
      value ??
      ""
    ).replace(
      /'/g,
      `'\\''`
    );
  }
}

const deploymentRollbackEngine =
  new DeploymentRollbackEngine();

export {
  DeploymentRollbackEngine,
};

export default deploymentRollbackEngine;