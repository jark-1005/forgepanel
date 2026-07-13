import deploymentRepository from "../repositories/deployments.repository.js";

import projectRepository from "../../projects/repositories/project.repository.js";

import serverRepository from "../../servers/repositories/server.repository.js";

import backupsService from "../../backups/services/backups.service.js";

import AppError from "../../../utils/AppError.js";
import backupsRepository from "../../backups/repositories/backups.repository.js";

import rollbackWorker from "../queue/rollback.worker.js";

import {
  nextSequence,
} from "../../../utils/sequence.js";

import deploymentQueue from "../queue/deployment.queue.js";

import deploymentWorker from "../queue/deployment.worker.js";

class DeploymentService {
  /*
  -------------------------------------------------------
  CREATE DEPLOYMENT
  -------------------------------------------------------
  */

  async create(data, currentUser) {
    /*
    -------------------------------------------------------
    LOAD PROJECT
    -------------------------------------------------------
    */

    const project =
      await projectRepository.findById(
    currentUser.organizationId,
    currentUser.workspaceId,
    data.project
);

    if (!project) {
      throw new AppError(
        "Project not found.",
        404
      );
    }

    /*
    -------------------------------------------------------
    RESOLVE PROJECT SERVER
    -------------------------------------------------------
    */

    const projectServerId =
      project.server?._id ||
      project.server;

    if (!projectServerId) {
      throw new AppError(
        "Project server is not configured.",
        409
      );
    }

    if (
      data.server &&
      data.server.toString() !==
        projectServerId.toString()
    ) {
      throw new AppError(
        "Deployment server does not match the project server.",
        409
      );
    }

    const server =
      await serverRepository.findByIdWithCredentials(
    currentUser.organizationId,
    currentUser.workspaceId,
    projectServerId
);

    if (!server) {
      throw new AppError(
        "Server not found.",
        404
      );
    }

    /*
    -------------------------------------------------------
    DEPLOYMENT LOCK
    -------------------------------------------------------
    */
    const lockedProject =
      await projectRepository.acquireDeploymentLock(
        project._id
      );

    if (!lockedProject) {
      throw new AppError(
        "Project deployment is currently locked.",
        409
      );
    }

    /*
    -------------------------------------------------------
    DEPLOYMENT NUMBER
    -------------------------------------------------------
    */

    const deploymentNumber =
      await nextSequence(
        "deployment"
      );

    /*
    -------------------------------------------------------
    ENVIRONMENT SNAPSHOT
    -------------------------------------------------------
    */

    const environmentSnapshot =
      Array.isArray(
        project.environmentVariables
      )
        ? project.environmentVariables.map(
            (environment) => ({
              key:
                environment.key,

              value:
                environment.value,
            })
          )
        : [];

    /*
    -------------------------------------------------------
    RESOLVE DEPLOYMENT METHOD
    -------------------------------------------------------
    */

    const deploymentMethod =
      project.deploymentType ||
      "pm2";

    /*
    -------------------------------------------------------
    CREATE DEPLOYMENT SNAPSHOT
    -------------------------------------------------------
    */

    const deployment =
      await deploymentRepository.create({
        project:
          project._id,

        server:
          server._id,

        deploymentNumber,
        organization:
    currentUser.organizationId,

workspace:
    currentUser.workspaceId,



        triggeredBy:
          currentUser._id,

        /*
        -------------------------------------------------------
        TRIGGER
        -------------------------------------------------------
        */

        trigger:
          data.trigger ||
          "manual",

        source:
          data.source ||
          "manual",

        /*
        -------------------------------------------------------
        SOURCE SNAPSHOT
        -------------------------------------------------------
        */

        repository:
          project.repository ||
          "",

        branch:
          project.branch ||
          "main",

        commitHash:
          data.commitHash ||
          project.lastCommitHash ||
          "",

        commitMessage:
          data.commitMessage ||
          project.lastCommitMessage ||
          "",

        commitAuthor:
          data.commitAuthor ||
          "",

        /*
        -------------------------------------------------------
        COMMAND SNAPSHOT
        -------------------------------------------------------
        */

        installCommand:
          project.installCommand ||
          "",

        buildCommand:
          project.buildCommand ||
          "",

        startCommand:
          project.startCommand ||
          "",

        /*
        -------------------------------------------------------
        DIRECTORY SNAPSHOT
        -------------------------------------------------------
        */

        buildDirectory:
          project.workingDirectory ||
          "",

        publishDirectory:
          project.publishDirectory ||
          "",

        deployedPath:
          project.deploymentPath ||
          "",

        /*
        -------------------------------------------------------
        DEPLOYMENT SNAPSHOT
        -------------------------------------------------------
        */

deploymentMethod,

processName:
  project.pm2Name ||
  "",

healthCheckUrl:
  data.healthCheckUrl ??
  project.healthCheckUrl ??
  "",

healthCheckInterval:
  data.healthCheckInterval ??
  project.healthCheckInterval ??
  5,

healthCheckRetries:
  data.healthCheckRetries ??
  project.healthCheckRetries ??
  3,

healthStatus:
  "pending",

environmentSnapshot,
        rollbackDeployment:
          data.rollbackDeployment ||
          null,

        rollbackAvailable:
          false,

        /*
        -------------------------------------------------------
        STATUS
        -------------------------------------------------------
        */

        status:
          "queued",

        errorMessage:
          "",

        startedAt:
          null,

        finishedAt:
          null,

        duration:
          0,

        exitCode:
          null,
      });

    /*
    -------------------------------------------------------
    PRE-DEPLOYMENT BACKUP
    -------------------------------------------------------
    */
let preDeploymentBackup =
  null;

try {
  preDeploymentBackup =
    await backupsService.createAndWait(
      {
        project:
          project._id,

        type:
          "project",

        method:
          "before-deployment",

        filename:
          `pre-deploy-${deploymentNumber}-${Date.now()}.tar.gz`,

        path:
          "/var/backups/forgepanel",

        compression:
          "tar.gz",
      },

      currentUser
    );

  /*
  -------------------------------------------------------
  LINK BACKUP TO DEPLOYMENT
  -------------------------------------------------------
  */

await deploymentRepository.update(
  currentUser.organizationId,
  currentUser.workspaceId,
  deployment._id,
  {
    preDeploymentBackup:
      preDeploymentBackup._id,
  }
);

deployment.preDeploymentBackup =
  preDeploymentBackup._id;
} catch (error) {
  await deploymentRepository.update(
     currentUser.organizationId,
  currentUser.workspaceId,
  deployment._id,
    {
      status:
        "failed",

      rollbackAvailable:
        false,

      errorMessage:
        `Pre-deployment backup failed: ${error.message}`,

      finishedAt:
        new Date(),

      duration:
        0,
    }
  );

  await projectRepository.releaseDeploymentLock(
    project._id
  );

  throw new AppError(
    `Deployment cancelled because the pre-deployment backup failed: ${error.message}`,
    500
  );
}
    /*
    -------------------------------------------------------
    QUEUE DEPLOYMENT
    -------------------------------------------------------
    */
try {
  deploymentQueue.add({
    projectId:
      project._id,

    deploymentId:
      deployment._id,

    handler: () =>
      deploymentWorker.execute(
        project,
        server,
        deployment
      ),
  });
} catch (error) {
  await deploymentRepository.update(
    currentUser.organizationId,
  currentUser.workspaceId,
  deployment._id,
    {
      status:
        "failed",

      errorMessage:
        `Unable to queue deployment: ${error.message}`,

      finishedAt:
        new Date(),
    }
  );

  await projectRepository.releaseDeploymentLock(
    project._id
  );

  throw error;
}
    /*
    -------------------------------------------------------
    RESPONSE
    -------------------------------------------------------
    */

    return {
      ...deployment.toObject(),

      status:
        "queued",
    };
  }

  /*
  -------------------------------------------------------
  GET ALL DEPLOYMENTS
  -------------------------------------------------------
  */

async getAll(
  currentUser,
  filter = {}
) {
  return deploymentRepository.findAll(
    currentUser.organizationId,
    currentUser.workspaceId,
    filter
  );
}

  /*
  -------------------------------------------------------
  GET DEPLOYMENT
  -------------------------------------------------------
  */

  async getById(id, currentUser ) {
    const deployment =
      await deploymentRepository.findById(
    currentUser.organizationId,
    currentUser.workspaceId,
    id
)

    if (!deployment) {
      throw new AppError(
        "Deployment not found.",
        404
      );
    }

    return deployment;
  }

  /*
  -------------------------------------------------------
  GET PROJECT DEPLOYMENTS
  -------------------------------------------------------
  */

  async getByProject(projectId,currentUser) {
    return deploymentRepository.findByProject(
    currentUser.organizationId,
    currentUser.workspaceId,
    projectId
)
  }

  /*
  -------------------------------------------------------
  GET SERVER DEPLOYMENTS
  -------------------------------------------------------
  */

async getByServer(
  serverId,
  currentUser
) {
  return deploymentRepository.findByServer(
    currentUser.organizationId,
    currentUser.workspaceId,
    serverId
  );
}

  /*
  -------------------------------------------------------
  UPDATE DEPLOYMENT STATUS
  -------------------------------------------------------
  */

async updateStatus(
  id,
  status,
  currentUser
) {
  await this.getById(
    id,
    currentUser
  );

  return deploymentRepository.updateStatus(
    currentUser.organizationId,
    currentUser.workspaceId,
    id,
    status
  );
}

/*
-------------------------------------------------------
ROLLBACK DEPLOYMENT
-------------------------------------------------------
*/

async rollback(
  id,
  currentUser
) {
  /*
  -------------------------------------------------------
  LOAD TARGET DEPLOYMENT
  -------------------------------------------------------
  */

  const targetDeployment =
  await deploymentRepository.findSuccessfulById(
    currentUser.organizationId,
    currentUser.workspaceId,
    id
  );

  if (!targetDeployment) {
    throw new AppError(
      "Successful deployment not found.",
      404
    );
  }

  const project =
  targetDeployment.project;

const serverId =
  targetDeployment.server?._id ||
  targetDeployment.server;

const server =
  await serverRepository.findByIdWithCredentials(
    currentUser.organizationId,
    currentUser.workspaceId,
    serverId
  );

if (!server) {
  throw new AppError(
    "Rollback server not found.",
    404
  );
}
/*
-------------------------------------------------------
RESOLVE CURRENT LIVE DEPLOYMENT
-------------------------------------------------------
*/

const previousDeployment =
  await deploymentRepository.findCurrentByProject(
    currentUser.organizationId,
    currentUser.workspaceId,
    project._id
  );
if (!previousDeployment) {
  throw new AppError(
    "Current live deployment could not be resolved.",
    409
  );
}

if (
  previousDeployment._id.toString() ===
  targetDeployment._id.toString()
) {
  throw new AppError(
    "The selected deployment is already the current live deployment.",
    409
  );
}
  /*
  -------------------------------------------------------
  PROJECT LOCK
  -------------------------------------------------------
  */


/*
-------------------------------------------------------
RESOLVE EXACT DEPLOYMENT BACKUP
-------------------------------------------------------
*/
const backupId =
  targetDeployment.releaseBackup?._id ||
  targetDeployment.releaseBackup;

if (!backupId) {
  throw new AppError(
  "This deployment does not have a successful release snapshot.",
    409
  );
}

const backup =
  await backupsRepository.findById(
    currentUser.organizationId,
    currentUser.workspaceId,
    backupId
  );
if (!backup) {
  throw new AppError(
    "The linked rollback backup was not found.",
    404
  );
}

if (
  backup.status !==
  "completed"
) {
  throw new AppError(
    "The linked rollback backup is not completed.",
    409
  );
}

/*
-------------------------------------------------------
NORMALIZE BACKUP PROJECT ID
-------------------------------------------------------
*/

const backupProjectId =
  backup.project?._id ||
  backup.project;

const targetProjectId =
  project?._id ||
  project;

if (
  !backupProjectId ||
  !targetProjectId ||
  backupProjectId.toString() !==
    targetProjectId.toString()
) {
  throw new AppError(
    "Rollback backup does not belong to this project.",
    409
  );
}

/*
-------------------------------------------------------
ATOMIC PROJECT LOCK
-------------------------------------------------------
*/
 const lockedProject =
    await projectRepository.acquireDeploymentLock(
      project._id
    );

  if (!lockedProject) {
    throw new AppError(
      "Project deployment is currently locked.",
      409
    );
  }
  /*
  -------------------------------------------------------
  CREATE ROLLBACK DEPLOYMENT
  -------------------------------------------------------
  */

  const deploymentNumber =
    await nextSequence(
      "deployment"
    );

  const rollbackDeployment =
    await deploymentRepository.create({
      deploymentNumber,

      project:
        project._id,

      server:
        server._id,

      triggeredBy:
        currentUser._id,

      trigger:
        "manual",

      source:
        "manual",

      repository:
        targetDeployment.repository,

      branch:
        targetDeployment.branch,

      commitHash:
        targetDeployment.commitHash,

      commitMessage:
        targetDeployment.commitMessage,

      commitAuthor:
        targetDeployment.commitAuthor,

      installCommand:
        targetDeployment.installCommand,

      buildCommand:
        targetDeployment.buildCommand,

      startCommand:
        targetDeployment.startCommand,

      buildDirectory:
        targetDeployment.buildDirectory,

      publishDirectory:
        targetDeployment.publishDirectory,

      deployedPath:
        targetDeployment.deployedPath,

      deploymentMethod:
        targetDeployment.deploymentMethod,

      processName:
        targetDeployment.processName,

      environmentSnapshot:
        targetDeployment.environmentSnapshot,

      healthCheckUrl:
        targetDeployment.healthCheckUrl,

      healthCheckInterval:
        targetDeployment.healthCheckInterval,

      healthCheckRetries:
        targetDeployment.healthCheckRetries,

      healthStatus:
        "pending",

      rollbackDeployment:
        targetDeployment._id,
previousDeployment:
  previousDeployment._id,
      rollbackBackup:
        backup._id,

      rollbackAvailable:
        false,

      status:
        "queued",
    });

  /*
  -------------------------------------------------------
  QUEUE ROLLBACK
  -------------------------------------------------------
  */

 try {
  deploymentQueue.add({
    projectId:
      project._id,

    deploymentId:
      rollbackDeployment._id,

    handler: () =>
      rollbackWorker.execute(
        project,
        server,
        rollbackDeployment,
        backup,
        previousDeployment
      ),
  });
} catch (error) {
  await deploymentRepository.update(
     currentUser.organizationId,
  currentUser.workspaceId,
  rollbackDeployment._id,
    {
      status:
        "failed",

      errorMessage:
        `Unable to queue rollback: ${error.message}`,

      finishedAt:
        new Date(),
    }
  );

  await projectRepository.releaseDeploymentLock(
    project._id
  );

  throw error;
}
  return rollbackDeployment;
}
/*
-------------------------------------------------------
CANCEL DEPLOYMENT
-------------------------------------------------------
*/

async cancel(id,currentUser) {
  /*
  -------------------------------------------------------
  REMOVE FROM IN-MEMORY QUEUE
  -------------------------------------------------------
  */

  const queueResult =
    deploymentQueue.cancel(id);

  if (
    !queueResult.success &&
    queueResult.reason ===
      "running"
  ) {
    throw new AppError(
      "Deployment has already started and cannot be cancelled.",
      409
    );
  }

  /*
  -------------------------------------------------------
  ATOMIC DATABASE CANCELLATION
  -------------------------------------------------------
  */

  const deployment =
  await deploymentRepository.cancelQueued(
    currentUser.organizationId,
    organization:
    id
  );

  if (deployment) {
    return deployment;
  }

  /*
  -------------------------------------------------------
  RESOLVE CURRENT STATE
  -------------------------------------------------------
  */

  const currentDeployment =
  await this.getById(
    id,
    currentUser
  );
  if (
    currentDeployment.status ===
    "cancelled"
  ) {
    return currentDeployment;
  }

  if (
    currentDeployment.status ===
    "running"
  ) {
    throw new AppError(
      "Deployment has already started and cannot be cancelled.",
      409
    );
  }

  throw new AppError(
    `Deployment cannot be cancelled while status is "${currentDeployment.status}".`,
    409
  );
}
  /*
  -------------------------------------------------------
  DELETE DEPLOYMENT
  -------------------------------------------------------
  */

  async delete(id,currentUser) {
   await this.getById(
  id,
  currentUser
);

return deploymentRepository.softDelete(
  currentUser.organizationId,
  currentUser.workspaceId,
  id
);
  }
}

export default new DeploymentService();