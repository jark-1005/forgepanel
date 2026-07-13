import backupEngine from "../helpers/backups.engine.js";

import backupRepository from "../repositories/backups.repository.js";

class BackupsWorker {
  /*
  -------------------------------------------------------
  EXECUTE BACKUP JOB
  -------------------------------------------------------
  */

  async execute(
    backup,
    project,
    server
  ) {
    try {
      /*
      -------------------------------------------------------
      MARK CREATING
      -------------------------------------------------------
      */

     await backupRepository.update(
  backup.organization,
  backup.workspace,
  backup._id,
  {
    status: "creating",
    errorMessage: "",
  }
);

      /*
      -------------------------------------------------------
      CREATE BACKUP
      -------------------------------------------------------
      */

      await backupEngine.create(
        backup,
        project,
        server
      );

      /*
      -------------------------------------------------------
      VERIFY BACKUP
      -------------------------------------------------------
      */

      const checksum =
        await backupEngine.verify(
          backup,
          server
        );

      /*
      -------------------------------------------------------
      MARK COMPLETED
      -------------------------------------------------------
      */

     return await backupRepository.update(
  backup.organization,
  backup.workspace,
  backup._id,
  {
    status: "completed",
    checksum,
    errorMessage: "",
  }
);
    } catch (error) {
      /*
      -------------------------------------------------------
      MARK FAILED
      -------------------------------------------------------
      */

    await backupRepository.update(
  backup.organization,
  backup.workspace,
  backup._id,
  {
    status: "failed",
    errorMessage:
      error.message ||
      "Backup failed.",
  }
);

      throw error;
    }
  }
}

export default new BackupsWorker();