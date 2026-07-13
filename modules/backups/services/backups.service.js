import backupRepository from "../repositories/backups.repository.js";

import projectRepository from "../../projects/repositories/project.repository.js";

import serverRepository from "../../servers/repositories/server.repository.js";

import backupsQueue from "../queue/backups.queue.js";

import backupsWorker from "../queue/backups.worker.js";

import backupEngine from "../helpers/backups.engine.js";

import AppError from "../../../utils/AppError.js";

class BackupsService {
  /*
  -------------------------------------------------------
  CREATE BACKUP
  -------------------------------------------------------
  */

async create(
  data,
  currentUser,
  options = {}
) {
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
      "Backup project not found.",
      404
    );
  }

  /*
  -------------------------------------------------------
  RESOLVE PROJECT SERVER
  -------------------------------------------------------
  */

  const serverId =
    project.server?._id ||
    project.server;

  if (!serverId) {
    throw new AppError(
      "Backup project server is not configured.",
      409
    );
  }

const server =
 await serverRepository.findByIdWithCredentials(
    currentUser.organizationId,
    currentUser.workspaceId,
    serverId
);

if (!server) {
  throw new AppError(
    "Backup server not found.",
    404
  );
}

  /*
  -------------------------------------------------------
  CREATE BACKUP
  -------------------------------------------------------
  */

  const backup =
    await backupRepository.create({
      ...data,

      server:
        server._id,
organization:
    currentUser.organizationId,

workspace:
    currentUser.workspaceId,
      createdBy:
        currentUser._id,

      status:
        "queued",
    });

  /*
  -------------------------------------------------------
  QUEUE BACKUP
  -------------------------------------------------------
  */

  if (
    options.queue !== false
  ) {
    backupsQueue.add({
      backupId:
        backup._id,

      handler: async () => {
        return backupsWorker.execute(
          backup,
          project,
          server
        );
      },
    });
  }

  return backup;
}
  /*
  -------------------------------------------------------
  CREATE BACKUP AND WAIT
  -------------------------------------------------------
  */

/*
-------------------------------------------------------
CREATE BACKUP AND WAIT
-------------------------------------------------------
*/

async createAndWait(
  data,
  currentUser
) {
  /*
  -------------------------------------------------------
  CREATE BACKUP
  -------------------------------------------------------
  */

  const backup =
    await this.create(
      data,
      currentUser,
      {
        queue: false,
      }
    );

  /*
  -------------------------------------------------------
  LOAD RELATIONSHIPS
  -------------------------------------------------------
  */

  const project =
    await projectRepository.findById(
    currentUser.organizationId,
    currentUser.workspaceId,
    backup.project
)

  if (!project) {
    throw new AppError(
      "Backup project not found.",
      404
    );
  }

  const serverId =
    project.server?._id ||
    project.server;

 const server =
  await serverRepository.findByIdWithCredentials(
    currentUser.organizationId,
    currentUser.workspaceId,
    serverId
);

if (!server) {
  throw new AppError(
    "Backup server not found.",
    404
  );
}

  /*
  -------------------------------------------------------
  EXECUTE BACKUP
  -------------------------------------------------------
  */

  await backupsWorker.execute(
    backup,
    project,
    server
  );

  /*
  -------------------------------------------------------
  LOAD COMPLETED BACKUP
  -------------------------------------------------------
  */

  const completedBackup =
    await backupRepository.findById(
      backup._id,
        currentUser.organizationId,
    currentUser.workspaceId,
    );

  if (!completedBackup) {
    throw new AppError(
      "Backup record was not found after execution.",
      500
    );
  }

  if (
    completedBackup.status !==
    "completed"
  ) {
    throw new AppError(
      completedBackup.errorMessage ||
        "Backup did not complete successfully.",
      500
    );
  }

  return completedBackup;
}

  /*
  -------------------------------------------------------
  GET ALL
  -------------------------------------------------------
  */

  async getAll(filter = {},currentUser) {
    return backupRepository.findAll(
    currentUser.organizationId,
    currentUser.workspaceId,
    filter
)
  }

  /*
  -------------------------------------------------------
  GET BY ID
  -------------------------------------------------------
  */

  async getById(id,currentUser) {
    const backup =
      await backupRepository.findById(
        id
      );

    if (
      !backup ||
      backup.isDeleted
    ) {
      throw new AppError(
        "Backup not found.",
        404
      );
    }

    return backup;
  }

  /*
  -------------------------------------------------------
  GET PROJECT BACKUPS
  -------------------------------------------------------
  */

  async getByProject(projectId,currentUser) {
    backupRepository.findByProject(
    currentUser.organizationId,
    currentUser.workspaceId,
    projectId
)
  }

  /*
  -------------------------------------------------------
  RESTORE
  -------------------------------------------------------
  */

  async restore(id, currentUser) {
    const backup =
      await this.getById(id);

    if (
      backup.status !== "completed"
    ) {
      throw new AppError(
        "Only completed backups can be restored.",
        409
      );
    }

    const project =
      await projectRepository.findById(
        backup.project._id ||
          backup.project
      );

    if (!project) {
      throw new AppError(
        "Project not found.",
        404
      );
    }

    const server =
   await serverRepository.findByIdWithCredentials(
        backup.server._id ||
          backup.server
      );

    if (!server) {
      throw new AppError(
        "Server not found.",
        404
      );
    }

    await backupRepository.update(
      currentUser.organizationId,
    currentUser.workspaceId,
    backup._id,
    data,
      {
        status: "restoring",
      }
    );

    try {
      await backupEngine.restore(
        backup,
        project,
        server
      );

      return backupRepository.update(
        currentUser.organizationId,
    currentUser.workspaceId,
    backup._id,
    data,
        {
          status: "completed",

          restoredAt: new Date(),

          restoredBy:
            currentUser._id,

          errorMessage: "",
        }
      );
    } catch (error) {
      await backupRepository.update(
       currentUser.organizationId,
    currentUser.workspaceId,
    backup._id,
    data,
        {
          status: "failed",

          errorMessage:
            error.message,
        }
      );

      throw error;
    }
  }

  /*
  -------------------------------------------------------
  DOWNLOAD
  -------------------------------------------------------
  */

  async download(id,currentUser) {
    const backup =
      await this.getById(id);

    if (
      backup.status !== "completed"
    ) {
      throw new AppError(
        "Backup is not ready for download.",
        409
      );
    }

    throw new AppError(
      "Remote backup download endpoint is not implemented yet.",
      501
    );
  }

  /*
  -------------------------------------------------------
  DELETE
  -------------------------------------------------------
  */

  async delete(id,currentUser) {
    const backup =
      await this.getById(id,currentUser);

    const server =
     await serverRepository.findByIdWithCredentials (
        backup.server._id ||
          backup.server
      );

    if (server) {
      try {
        await backupEngine.remove(
          backup,
          server
        );
      } catch (error) {
        throw new AppError(
          `Unable to remove backup file: ${error.message}`,
          500
        );
      }
    }

    return backupRepository.softDelete(
    currentUser.organizationId,
    currentUser.workspaceId,
    id
    );
  }
}

export default new BackupsService();