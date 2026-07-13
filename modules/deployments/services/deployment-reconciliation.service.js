import deploymentRepository from "../repositories/deployments.repository.js";

import projectRepository from "../../projects/repositories/project.repository.js";

import serverRepository from "../../servers/repositories/server.repository.js";

import sshPool from "../../../integrations/ssh/ssh.pool.js";

class DeploymentReconciliationService {
  constructor() {
    this.running =
      false;
  }

  /*
  -------------------------------------------------------
  RECONCILE ALL CURRENT DEPLOYMENTS
  -------------------------------------------------------
  */

 /*
-------------------------------------------------------
RECONCILE ALL DEPLOYMENTS
-------------------------------------------------------
*/

async reconcileAll() {
  if (this.running) {
    return {
      skipped: true,

      reason:
        "reconciliation-already-running",
    };
  }

  this.running =
    true;

  const results = [];

  try {
    /*
    -------------------------------------------------------
    RECOVER INTERRUPTED DEPLOYMENTS
    -------------------------------------------------------
    */

    const interruptedDeployments =
      await deploymentRepository
        .findInterruptedDeployments();

    for (
      const deployment
      of interruptedDeployments
    ) {
      try {
     await deploymentRepository.update(
    deployment.organization,
    deployment.workspace,
    deployment._id,
    {
        status: "failed",

        healthStatus: "unhealthy",

        finishedAt: new Date(),

        errorMessage:
            "Deployment interrupted because the ForgePanel backend restarted.",
    }
);

       await projectRepository.releaseDeploymentLock(
    deployment.organization,
    deployment.workspace,
    deployment.project?._id ||
    deployment.project
);

        results.push({
          deploymentId:
            deployment._id,

          success:
            true,

          recovered:
            true,

          reason:
            "interrupted-deployment",
        });
      } catch (error) {
        console.error(
          `Interrupted deployment recovery failed for ${deployment._id}:`,
          error
        );

        results.push({
          deploymentId:
            deployment._id,

          success:
            false,

          recovered:
            false,

          error:
            error.message,
        });
      }
    }

    /*
    -------------------------------------------------------
    RECONCILE CURRENT DEPLOYMENTS
    -------------------------------------------------------
    */

    const currentDeployments =
      await deploymentRepository
        .findAllCurrent();

    for (
      const deployment
      of currentDeployments
    ) {
      try {
        const result =
          await this.reconcileDeployment(
            deployment
          );

        results.push({
          deploymentId:
            deployment._id,

          success:
            true,

          ...result,
        });
      } catch (error) {
        console.error(
          `Deployment reconciliation failed for ${deployment._id}:`,
          error
        );

        results.push({
          deploymentId:
            deployment._id,

          success:
            false,

          error:
            error.message,
        });
      }
    }

    return {
      success:
        true,

      checked:
        interruptedDeployments.length +
        currentDeployments.length,

      interrupted:
        interruptedDeployments.length,

      current:
        currentDeployments.length,

      results,
    };
  } finally {
    this.running =
      false;
  }
}

  /*
  -------------------------------------------------------
  RECONCILE DEPLOYMENT
  -------------------------------------------------------
  */

  async reconcileDeployment(
    deployment
  ) {
    const projectId =
      deployment.project?._id ||
      deployment.project;

    const serverId =
      deployment.server?._id ||
      deployment.server;

    /*
    -------------------------------------------------------
    LOAD PROJECT
    -------------------------------------------------------
    */

   const project =
    await projectRepository.findById(
        deployment.organization,
        deployment.workspace,
        projectId
    );
    if (!project) {
      throw new Error(
        "Deployment project was not found."
      );
    }

    /*
    -------------------------------------------------------
    LOAD SERVER
    -------------------------------------------------------
    */

    const server =
    await serverRepository.findByIdWithCredentials(
        deployment.organization,
        deployment.workspace,
        serverId
    );

    if (!server) {
      await projectRepository.update(
         deployment.organization,
    deployment.workspace,
    project._id,
        {
          status:
            "errored",
        }
      );

      throw new Error(
        "Deployment server was not found."
      );
    }

    /*
    -------------------------------------------------------
    CONNECT SERVER
    -------------------------------------------------------
    */

    const ssh =
      await sshPool.get(
        server
      );

    try {
      /*
      -------------------------------------------------------
      PROCESS CHECK
      -------------------------------------------------------
      */

      const processHealthy =
        await this.checkProcess(
          ssh,
          deployment
        );

      /*
      -------------------------------------------------------
      HTTP HEALTH CHECK
      -------------------------------------------------------
      */

      const applicationHealthy =
        await this.checkApplicationHealth(
          ssh,
          deployment
        );

      const healthy =
        processHealthy &&
        applicationHealthy;

      /*
      -------------------------------------------------------
      REPAIR PROJECT STATE
      -------------------------------------------------------
      */

      if (healthy) {
        await projectRepository.update(
          deployment.organization,
    deployment.workspace,
    project._id,
          {
            status:
              "running",

            deploymentLocked:
              false,

            lastBuildStatus:
              "success",
          }
        );

        return {
          healthy:
            true,

          processHealthy,

          applicationHealthy,
        };
      }

      await projectRepository.update(
         deployment.organization,
    deployment.workspace,
    project._id,
        {
          status:
            "errored",

          deploymentLocked:
            false,
        }
      );

      return {
        healthy:
          false,

        processHealthy,

        applicationHealthy,
      };
    } finally {
      sshPool.release(
        server._id
      );
    }
  }

  /*
  -------------------------------------------------------
  CHECK PROCESS
  -------------------------------------------------------
  */

  async checkProcess(
    ssh,
    deployment
  ) {
    /*
    -------------------------------------------------------
    STATIC APPLICATION
    -------------------------------------------------------
    */

    if (
      deployment.deploymentMethod ===
      "static"
    ) {
      const publishDirectory =
        deployment.publishDirectory ||
        "dist";

      const path =
        `${deployment.deployedPath}/${publishDirectory}`;

      const result =
        await ssh.exec(
          `test -d "${this.escapeDoubleQuoted(
            path
          )}"`
        );

      return result.success;
    }

    /*
    -------------------------------------------------------
    PM2 APPLICATION
    -------------------------------------------------------
    */

    if (
      !deployment.processName ||
      !deployment.processName.trim()
    ) {
      return false;
    }

    const processName =
      this.escapeDoubleQuoted(
        deployment.processName
      );

    const result =
      await ssh.exec(
        `pm2 jlist`
      );

    if (!result.success) {
      return false;
    }

    try {
      const processes =
        JSON.parse(
          result.stdout
        );

      const process =
        processes.find(
          (item) =>
            item.name ===
            deployment.processName
        );

      return (
        process?.pm2_env
          ?.status ===
        "online"
      );
    } catch {
      return false;
    }
  }

  /*
  -------------------------------------------------------
  CHECK APPLICATION HEALTH
  -------------------------------------------------------
  */

  async checkApplicationHealth(
    ssh,
    deployment
  ) {
    const healthCheckUrl =
      deployment.healthCheckUrl?.trim();

    /*
    -------------------------------------------------------
    NO HEALTH URL
    -------------------------------------------------------
    */

    if (!healthCheckUrl) {
      return true;
    }

    const safeUrl =
      this.escapeDoubleQuoted(
        healthCheckUrl
      );

    const result =
      await ssh.exec(
        `
          curl
          --silent
          --show-error
          --location
          --max-time 10
          --output /dev/null
          --write-out "%{http_code}"
          "${safeUrl}"
        `
          .split("\n")
          .map((line) =>
            line.trim()
          )
          .filter(Boolean)
          .join(" ")
      );

    if (!result.success) {
      return false;
    }

    const statusCode =
      Number(
        result.stdout.trim()
      );

    return (
      statusCode >= 200 &&
      statusCode < 400
    );
  }

  /*
  -------------------------------------------------------
  ESCAPE
  -------------------------------------------------------
  */

  escapeDoubleQuoted(value) {
    return String(value ?? "")
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/`/g, "\\`")
      .replace(/\$/g, "\\$");
  }
}

export default new DeploymentReconciliationService();