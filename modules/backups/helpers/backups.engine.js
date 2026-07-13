import sshPool from "../../../integrations/ssh/ssh.pool.js";

class BackupEngine {
  /*
  -------------------------------------------------------
  CREATE BACKUP
  -------------------------------------------------------
  */

  async create(backup, project, server) {
    const ssh = await sshPool.get(server);

    try {
      const backupFile =
        `${backup.path}/${backup.filename}`;

      const command = `
        mkdir -p "${backup.path}" &&
        tar -czf "${backupFile}" \
        -C "${project.deploymentPath}" .
      `;

      const result =
        await ssh.exec(command);

      if (!result.success) {
        throw new Error(
          result.stderr ||
          "Backup creation failed."
        );
      }

      return backupFile;
    } finally {
      sshPool.release(server._id);
    }
  }

  /*
  -------------------------------------------------------
  RESTORE BACKUP
  -------------------------------------------------------
  */

  async restore(backup, project, server) {
    const ssh = await sshPool.get(server);

    try {
      const command = `
        mkdir -p "${project.deploymentPath}" &&
        tar -xzf "${backup.path}/${backup.filename}" \
        -C "${project.deploymentPath}"
      `;

      const result =
        await ssh.exec(command);

      if (!result.success) {
        throw new Error(
          result.stderr ||
          "Backup restore failed."
        );
      }

      return true;
    } finally {
      sshPool.release(server._id);
    }
  }

  /*
  -------------------------------------------------------
  VERIFY BACKUP
  -------------------------------------------------------
  */

  async verify(backup, server) {
    const ssh = await sshPool.get(server);

    try {
      const backupFile =
        `${backup.path}/${backup.filename}`;

      const result =
        await ssh.exec(
          `sha256sum "${backupFile}"`
        );

      if (!result.success) {
        throw new Error(
          result.stderr ||
          "Backup verification failed."
        );
      }

      const checksum =
        result.stdout
          .trim()
          .split(/\s+/)[0];

      if (!checksum) {
        throw new Error(
          "Backup checksum could not be generated."
        );
      }

      return checksum;
    } finally {
      sshPool.release(server._id);
    }
  }

  /*
  -------------------------------------------------------
  REMOVE BACKUP
  -------------------------------------------------------
  */

  async remove(backup, server) {
    const ssh = await sshPool.get(server);

    try {
      const backupFile =
        `${backup.path}/${backup.filename}`;

      const result =
        await ssh.exec(
          `rm -f "${backupFile}"`
        );

      if (!result.success) {
        throw new Error(
          result.stderr ||
          "Backup removal failed."
        );
      }

      return true;
    } finally {
      sshPool.release(server._id);
    }
  }
}

export default new BackupEngine();