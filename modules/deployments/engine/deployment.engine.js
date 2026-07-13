import sshPool from "../../../integrations/ssh/ssh.pool.js";

import deploymentLogService from "../services/deployment-log.service.js";

class DeploymentEngine {
  /*
  -------------------------------------------------------
  EXECUTE DEPLOYMENT
  -------------------------------------------------------
  */

  async execute(
    project,
    server,
    deployment
  ) {
    const ssh =
      await sshPool.get(server);

    const results = [];

    try {
      await deploymentLogService.info(
        deployment._id,
        project._id,
        server._id,
        `Deployment #${deployment.deploymentNumber} started.`
      );

      /*
      -------------------------------------------------------
      VALIDATE SNAPSHOT
      -------------------------------------------------------
      */

      this.validateSnapshot(
        deployment
      );

      /*
      -------------------------------------------------------
      PREPARE DEPLOYMENT DIRECTORY
      -------------------------------------------------------
      */

      await this.runCommand(
        ssh,
        project,
        server,
        deployment,
        `mkdir -p "${this.escapeDoubleQuoted(
          deployment.deployedPath
        )}"`,
        results,
        "prepare"
      );

      /*
      -------------------------------------------------------
      SOURCE CODE
      -------------------------------------------------------
      */

      if (
        deployment.repository &&
        deployment.repository.trim()
      ) {
        await this.deployRepository(
          ssh,
          project,
          server,
          deployment,
          results
        );
      }

      /*
      -------------------------------------------------------
      ENVIRONMENT VARIABLES
      -------------------------------------------------------
      */

      await this.writeEnvironment(
        ssh,
        project,
        server,
        deployment,
        results
      );

      /*
      -------------------------------------------------------
      INSTALL DEPENDENCIES
      -------------------------------------------------------
      */

      if (
        deployment.installCommand &&
        deployment.installCommand.trim()
      ) {
        await this.runInDeployment(
          ssh,
          project,
          server,
          deployment,
          deployment.installCommand,
          results,
          "install"
        );
      }

      /*
      -------------------------------------------------------
      BUILD PROJECT
      -------------------------------------------------------
      */

      if (
        deployment.buildCommand &&
        deployment.buildCommand.trim()
      ) {
        await this.runInDeployment(
          ssh,
          project,
          server,
          deployment,
          deployment.buildCommand,
          results,
          "build"
        );
      }

      /*
      -------------------------------------------------------
      START APPLICATION
      -------------------------------------------------------
      */

switch (
  deployment.deploymentMethod
) {
  case "pm2":
    await this.deployPM2(
      ssh,
      project,
      server,
      deployment,
      results
    );
    break;

  case "static":
    await this.deployStatic(
      ssh,
      project,
      server,
      deployment,
      results
    );
    break;

  case "python":
    await this.deployPython(
      ssh,
      project,
      server,
      deployment,
      results
    );
    break;

  default:
    throw new Error(
      `Unsupported deployment method: ${deployment.deploymentMethod}`
    );
}

/*
-------------------------------------------------------
HEALTH CHECK
-------------------------------------------------------
*/

await this.healthCheck(
  ssh,
  project,
  server,
  deployment,
  results
);

/*
-------------------------------------------------------
SUCCESS LOG
-------------------------------------------------------
*/

await deploymentLogService.success(
  deployment._id,
  project._id,
  server._id,
  `Deployment #${deployment.deploymentNumber} completed successfully.`
);
      return results;
    } catch (error) {
      await deploymentLogService.error(
        deployment._id,
        project._id,
        server._id,
        error.message ||
          "Deployment execution failed."
      );

      throw error;
    } finally {
      sshPool.release(
        server._id
      );
    }
  }

  /*
  -------------------------------------------------------
  VALIDATE SNAPSHOT
  -------------------------------------------------------
  */

validateSnapshot(deployment) {
  if (
    !deployment.deployedPath ||
    !deployment.deployedPath.trim()
  ) {
    throw new Error(
      "Deployment path is missing from deployment snapshot."
    );
  }

  if (
    !deployment.deploymentMethod
  ) {
    throw new Error(
      "Deployment method is missing from deployment snapshot."
    );
  }

  const supportedMethods = [
    "pm2",
    "static",
    "python",
  ];

  if (
    !supportedMethods.includes(
      deployment.deploymentMethod
    )
  ) {
    throw new Error(
      `Unsupported deployment method: ${deployment.deploymentMethod}`
    );
  }
}

  /*
  -------------------------------------------------------
  DEPLOY REPOSITORY
  -------------------------------------------------------
  */

  async deployRepository(
    ssh,
    project,
    server,
    deployment,
    results
  ) {
    const repository =
      this.escapeDoubleQuoted(
        deployment.repository
      );

    const branch =
      this.escapeDoubleQuoted(
        deployment.branch ||
          "main"
      );

    const deploymentPath =
      this.escapeDoubleQuoted(
        deployment.deployedPath
      );

    const gitDirectory =
      `${deploymentPath}/.git`;

    const command = `
      if [ -d "${gitDirectory}" ]; then
        cd "${deploymentPath}" &&
        git fetch origin &&
        git checkout "${branch}" &&
        git reset --hard "origin/${branch}"
      else
        rm -rf "${deploymentPath}" &&
        git clone --branch "${branch}" "${repository}" "${deploymentPath}"
      fi
    `;

    await this.runCommand(
      ssh,
      project,
      server,
      deployment,
      command,
      results,
      "repository"
    );
  }

  /*
  -------------------------------------------------------
  WRITE ENVIRONMENT VARIABLES
  -------------------------------------------------------
  */

  async writeEnvironment(
    ssh,
    project,
    server,
    deployment,
    results
  ) {
    if (
      !Array.isArray(
        deployment.environmentSnapshot
      ) ||
      deployment.environmentSnapshot
        .length === 0
    ) {
      return;
    }

    const environmentContent =
      deployment.environmentSnapshot
        .filter(
          (environment) =>
            environment?.key
        )
        .map(
          (environment) =>
            `${environment.key}=${this.escapeEnvValue(
              environment.value
            )}`
        )
        .join("\n");

    if (!environmentContent) {
      return;
    }

    const encodedContent =
      Buffer.from(
        `${environmentContent}\n`,
        "utf8"
      ).toString("base64");

    const deploymentPath =
      this.escapeDoubleQuoted(
        deployment.deployedPath
      );

    const command = `
      echo "${encodedContent}" |
      base64 -d >
      "${deploymentPath}/.env"
    `;

    await this.runCommand(
      ssh,
      project,
      server,
      deployment,
      command,
      results,
      "prepare"
    );
  }

  /*
  -------------------------------------------------------
  PM2 DEPLOYMENT
  -------------------------------------------------------
  */

 async deployPM2(
  ssh,
  project,
  server,
  deployment,
  results
) {
  if (
    !deployment.processName ||
    !deployment.processName.trim()
  ) {
    throw new Error(
      "PM2 process name is missing from deployment snapshot."
    );
  }

  if (
    !deployment.startCommand ||
    !deployment.startCommand.trim()
  ) {
    throw new Error(
      "Start command is required for PM2 deployment."
    );
  }

  const processName =
    this.escapeDoubleQuoted(
      deployment.processName
    );

  const startCommand =
    deployment.startCommand.trim();

  const deploymentPath =
    this.escapeDoubleQuoted(
      deployment.deployedPath
    );

  const command = `
    cd "${deploymentPath}" &&
    if pm2 describe "${processName}" >/dev/null 2>&1; then
      pm2 restart "${processName}" --update-env
    else
      pm2 start ${startCommand} --name "${processName}"
    fi &&
    pm2 save
  `;

  await this.runCommand(
    ssh,
    project,
    server,
    deployment,
    command,
    results,
    "start"
  );
}
  /*
  -------------------------------------------------------
  STATIC DEPLOYMENT
  -------------------------------------------------------
  */

  async deployStatic(
    ssh,
    project,
    server,
    deployment,
    results
  ) {
    const publishDirectory =
      deployment.publishDirectory ||
      "dist";

    const deploymentPath =
      this.escapeDoubleQuoted(
        deployment.deployedPath
      );

    const safePublishDirectory =
      this.escapeDoubleQuoted(
        publishDirectory
      );

    const command = `
      cd "${deploymentPath}" &&
      test -d "${safePublishDirectory}"
    `;

    await this.runCommand(
      ssh,
      project,
      server,
      deployment,
      command,
      results,
      "start"
    );

    await deploymentLogService.info(
      deployment._id,
      project._id,
      server._id,
      `Static build ready at ${deployment.deployedPath}/${publishDirectory}.`
    );
  }

  /*
  -------------------------------------------------------
  PYTHON DEPLOYMENT
  -------------------------------------------------------
  */

async deployPython(
  ssh,
  project,
  server,
  deployment,
  results
) {
  if (
    !deployment.processName ||
    !deployment.processName.trim()
  ) {
    throw new Error(
      "Process name is missing from deployment snapshot."
    );
  }

  if (
    !deployment.startCommand ||
    !deployment.startCommand.trim()
  ) {
    throw new Error(
      "Start command is required for Python deployment."
    );
  }

  const processName =
    this.escapeDoubleQuoted(
      deployment.processName
    );

  const deploymentPath =
    this.escapeDoubleQuoted(
      deployment.deployedPath
    );

  const startCommand =
    this.escapeDoubleQuoted(
      deployment.startCommand.trim()
    );

  const command = `
    cd "${deploymentPath}" &&
    if pm2 describe "${processName}" >/dev/null 2>&1; then
      pm2 restart "${processName}" --update-env
    else
      pm2 start "${startCommand}" --name "${processName}" --interpreter bash
    fi &&
    pm2 save
  `;

  await this.runCommand(
    ssh,
    project,
    server,
    deployment,
    command,
    results,
    "start"
  );
}
  /*
  -------------------------------------------------------
  RUN COMMAND IN DEPLOYMENT DIRECTORY
  -------------------------------------------------------
  */

  async runInDeployment(
    ssh,
    project,
    server,
    deployment,
    command,
    results,
    step = "command"
  ) {
    const deploymentPath =
      this.escapeDoubleQuoted(
        deployment.deployedPath
      );

    return this.runCommand(
      ssh,
      project,
      server,
      deployment,
      `cd "${deploymentPath}" && ${command}`,
      results,
      step
    );
  }

  /*
  -------------------------------------------------------
  RUN COMMAND
  -------------------------------------------------------
  */

  async runCommand(
    ssh,
    project,
    server,
    deployment,
    command,
    results,
    step = "command"
  ) {
    const normalizedCommand =
      command
        .split("\n")
        .map((line) =>
          line.trim()
        )
        .filter(Boolean)
        .join(" ");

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

    if (!result.success) {
      throw new Error(
        result.stderr ||
          `Deployment command failed during ${step}.`
      );
    }

    return result;
  }
/*
-------------------------------------------------------
HEALTH CHECK
-------------------------------------------------------
*/

async healthCheck(
  ssh,
  project,
  server,
  deployment,
  results
) {
  const healthCheckUrl =
    deployment.healthCheckUrl?.trim();

  /*
  -------------------------------------------------------
  SKIP HEALTH CHECK
  -------------------------------------------------------
  */

  if (!healthCheckUrl) {
    await deploymentLogService.info(
      deployment._id,
      project._id,
      server._id,
      "Health check skipped because no health URL is configured."
    );

    deployment.healthStatus =
      "skipped";

    return {
      success: true,

      skipped: true,
    };
  }

  deployment.healthStatus =
    "checking";

  const retries =
    Math.max(
      Number(
        deployment.healthCheckRetries
      ) || 3,
      1
    );

  const interval =
    Math.max(
      Number(
        deployment.healthCheckInterval
      ) || 5,
      1
    );

  const safeUrl =
    this.escapeDoubleQuoted(
      healthCheckUrl
    );

  /*
  -------------------------------------------------------
  INITIAL APPLICATION START WAIT
  -------------------------------------------------------
  */

  await deploymentLogService.info(
    deployment._id,
    project._id,
    server._id,
    `Waiting ${interval} seconds before health check.`
  );

  await this.sleep(
    interval * 1000
  );

  /*
  -------------------------------------------------------
  HEALTH CHECK RETRIES
  -------------------------------------------------------
  */

  for (
    let attempt = 1;
    attempt <= retries;
    attempt++
  ) {
    await deploymentLogService.info(
      deployment._id,
      project._id,
      server._id,
      `Health check attempt ${attempt}/${retries}.`
    );

    const command = `
      curl
      --silent
      --show-error
      --location
      --max-time 10
      --output /dev/null
      --write-out "%{http_code}"
      "${safeUrl}"
    `;

    const result =
      await this.runCommandAllowFailure(
        ssh,
        project,
        server,
        deployment,
        command,
        results,
        "health"
      );

    const statusCode =
      Number(
        result.stdout.trim()
      );

    if (
      result.success &&
      statusCode >= 200 &&
      statusCode < 400
    ) {
      deployment.healthStatus =
        "healthy";

      await deploymentLogService.success(
        deployment._id,
        project._id,
        server._id,
        `Application health check passed with HTTP ${statusCode}.`
      );

      return {
        success: true,

        statusCode,

        attempt,
      };
    }

    await deploymentLogService.warning(
      deployment._id,
      project._id,
      server._id,
      `Health check attempt ${attempt} failed${
        statusCode
          ? ` with HTTP ${statusCode}`
          : ""
      }.`
    );

    if (attempt < retries) {
      await this.sleep(
        interval * 1000
      );
    }
  }

  /*
  -------------------------------------------------------
  HEALTH CHECK FAILED
  -------------------------------------------------------
  */

  deployment.healthStatus =
    "unhealthy";

  throw new Error(
    `Application health check failed after ${retries} attempts.`
  );
}

/*
-------------------------------------------------------
RUN COMMAND ALLOW FAILURE
-------------------------------------------------------
*/

async runCommandAllowFailure(
  ssh,
  project,
  server,
  deployment,
  command,
  results,
  step = "command"
) {
  const normalizedCommand =
    command
      .split("\n")
      .map((line) =>
        line.trim()
      )
      .filter(Boolean)
      .join(" ");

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

/*
-------------------------------------------------------
SLEEP
-------------------------------------------------------
*/

sleep(ms) {
  return new Promise(
    (resolve) =>
      setTimeout(resolve, ms)
  );
}
  /*
  -------------------------------------------------------
  ESCAPE DOUBLE QUOTED SHELL VALUE
  -------------------------------------------------------
  */

  escapeDoubleQuoted(value) {
    return String(value ?? "")
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/`/g, "\\`")
      .replace(/\$/g, "\\$");
  }

  /*
  -------------------------------------------------------
  ESCAPE ENV VALUE
  -------------------------------------------------------
  */

  escapeEnvValue(value) {
    const normalized =
      String(value ?? "");

    return JSON.stringify(
      normalized
    );
  }
}

export default new DeploymentEngine();