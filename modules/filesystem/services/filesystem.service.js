import serverRepository from "../../servers/repositories/server.repository.js";

import sshPool from "../../../integrations/ssh/ssh.pool.js";

import AppError from "../../../utils/AppError.js";

import {
  assertSafeDestructivePath,
} from "../helpers/filesystem.helpers.js";

import filesystemRepository from "../repositories/filesystem.repository.js";

import {
  commands,
} from "../helpers/filesystem.commands.js";

class FileSystemService {
  /*
  -------------------------------------------------------
  GET SERVER
  -------------------------------------------------------
  */

  async getServer(serverId) {
    const server =
      await serverRepository.findById(
        serverId
      );

    if (!server) {
      throw new AppError(
        "Server not found.",
        404
      );
    }

    return server;
  }

  /*
  -------------------------------------------------------
  GET SSH CLIENT
  -------------------------------------------------------
  */

  async getSSH(serverId) {
    const server =
      await this.getServer(serverId);

    const client =
      await sshPool.get(server);

    return {
      server,
      client,
    };
  }

  /*
  -------------------------------------------------------
  WITH SSH
  -------------------------------------------------------
  */

  async withSSH(
    serverId,
    callback
  ) {
    const {
      server,
      client,
    } = await this.getSSH(serverId);

    try {
      return await callback(
        client,
        server
      );
    } finally {
      sshPool.release(server._id);
    }
  }

  /*
  -------------------------------------------------------
  WITH SFTP
  -------------------------------------------------------
  */

  async withSFTP(
    serverId,
    callback
  ) {
    return this.withSSH(
      serverId,
      async (client) => {
        const sftp =
          client.sftpService;

        if (!sftp) {
          throw new AppError(
            "SFTP service is unavailable.",
            500
          );
        }

        return callback(
          sftp,
          client
        );
      }
    );
  }

  /*
  -------------------------------------------------------
  RECORD FILE OPERATION
  -------------------------------------------------------
  */

  async recordOperation(data) {
    try {
      return await filesystemRepository.create(
        data
      );
    } catch (error) {
      console.error(
        "Failed to record filesystem operation:",
        error.message
      );

      return null;
    }
  }

  /*
  -------------------------------------------------------
  RECORD SUCCESS
  -------------------------------------------------------
  */

  async recordSuccess({
    serverId,
    currentUser,
    operation,
    path,
    target = "",
    message = "",
  }) {
    if (!currentUser?._id) {
      return null;
    }

    return this.recordOperation({
      server: serverId,
      user: currentUser._id,
      operation,
      path,
      target,
      success: true,
      message,
    });
  }

  /*
  -------------------------------------------------------
  LIST DIRECTORY
  -------------------------------------------------------
  */

  async list(
    serverId,
    path = "/"
  ) {
    return this.withSFTP(
      serverId,
      (sftp) =>
        sftp.list(path)
    );
  }

  /*
  -------------------------------------------------------
  FILE INFO
  -------------------------------------------------------
  */

  async stat(serverId, path) {
    return this.withSFTP(
      serverId,
      (sftp) =>
        sftp.stat(path)
    );
  }

  /*
  -------------------------------------------------------
  READ FILE
  -------------------------------------------------------
  */

  async read(serverId, path) {
    return this.withSFTP(
      serverId,
      (sftp) =>
        sftp.read(path)
    );
  }

  /*
  -------------------------------------------------------
  WRITE FILE
  -------------------------------------------------------
  */

  async write(
    serverId,
    path,
    content,
    currentUser
  ) {
    await this.withSFTP(
      serverId,
      (sftp) =>
        sftp.write(
          path,
          content
        )
    );

    await this.recordSuccess({
      serverId,
      currentUser,
      operation: "edit",
      path,
      message:
        "File saved successfully.",
    });

    return {
      success: true,
      message:
        "File saved successfully.",
    };
  }

  /*
  -------------------------------------------------------
  DELETE FILE
  -------------------------------------------------------
  */

  async delete(
    serverId,
    path,
    currentUser
  ) {
    const safePath =
      assertSafeDestructivePath(
        path
      );

    await this.withSFTP(
      serverId,
      (sftp) =>
        sftp.delete(safePath)
    );

    await this.recordSuccess({
      serverId,
      currentUser,
      operation: "delete",
      path: safePath,
      message:
        "File deleted successfully.",
    });

    return {
      success: true,
      message:
        "File deleted successfully.",
    };
  }

  /*
  -------------------------------------------------------
  CREATE DIRECTORY
  -------------------------------------------------------
  */

  async mkdir(
    serverId,
    path,
    currentUser
  ) {
    await this.withSFTP(
      serverId,
      (sftp) =>
        sftp.mkdir(path)
    );

    await this.recordSuccess({
      serverId,
      currentUser,
      operation: "mkdir",
      path,
      message:
        "Folder created successfully.",
    });

    return {
      success: true,
      message:
        "Folder created successfully.",
    };
  }

  /*
  -------------------------------------------------------
  RENAME
  -------------------------------------------------------
  */

  async rename(
    serverId,
    oldPath,
    newPath,
    currentUser
  ) {
    await this.withSFTP(
      serverId,
      (sftp) =>
        sftp.rename(
          oldPath,
          newPath
        )
    );

    await this.recordSuccess({
      serverId,
      currentUser,
      operation: "rename",
      path: oldPath,
      target: newPath,
      message:
        "Renamed successfully.",
    });

    return {
      success: true,
      message:
        "Renamed successfully.",
    };
  }

  /*
  -------------------------------------------------------
  CHMOD
  -------------------------------------------------------
  */

  async chmod(
    serverId,
    path,
    mode,
    currentUser
  ) {
    await this.withSFTP(
      serverId,
      (sftp) =>
        sftp.chmod(
          path,
          mode
        )
    );

    await this.recordSuccess({
      serverId,
      currentUser,
      operation: "chmod",
      path,
      target: mode.toString(8),
      message:
        "Permissions updated.",
    });

    return {
      success: true,
      message:
        "Permissions updated.",
    };
  }

  /*
  -------------------------------------------------------
  UPLOAD
  -------------------------------------------------------
  */

  async upload(
    serverId,
    localPath,
    remotePath,
    onProgress = () => {},
    currentUser = null
  ) {
    await this.withSFTP(
      serverId,
      (sftp) =>
        sftp.upload(
          localPath,
          remotePath,
          onProgress
        )
    );

    await this.recordSuccess({
      serverId,
      currentUser,
      operation: "upload",
      path: remotePath,
      message:
        "Upload completed.",
    });

    return {
      success: true,
      message:
        "Upload completed.",
    };
  }

  /*
  -------------------------------------------------------
  DOWNLOAD
  -------------------------------------------------------
  */

  async download(
    serverId,
    remotePath,
    localPath,
    onProgress = () => {},
    currentUser = null
  ) {
    await this.withSFTP(
      serverId,
      (sftp) =>
        sftp.download(
          remotePath,
          localPath,
          onProgress
        )
    );

    await this.recordSuccess({
      serverId,
      currentUser,
      operation: "download",
      path: remotePath,
      message:
        "Download completed.",
    });

    return {
      success: true,
      message:
        "Download completed.",
    };
  }

  /*
  -------------------------------------------------------
  SEARCH
  -------------------------------------------------------
  */

  async search(
    serverId,
    directory,
    keyword
  ) {
    return this.withSSH(
      serverId,
      async (ssh) => {
        const result =
          await ssh.exec(
            commands.search(
              directory,
              keyword
            )
          );

        if (!result.success) {
          throw new AppError(
            result.stderr ||
              "Filesystem search failed.",
            500
          );
        }

        return result.stdout
          .split("\n")
          .filter(Boolean);
      }
    );
  }

  /*
  -------------------------------------------------------
  DELETE RECURSIVE
  -------------------------------------------------------
  */

  async deleteRecursive(
    serverId,
    path,
    currentUser
  ) {
    const safePath =
      assertSafeDestructivePath(
        path
      );

    const result =
      await this.withSSH(
        serverId,
        async (ssh) => {
          const commandResult =
            await ssh.exec(
              commands.deleteRecursive(
                safePath
              )
            );

          if (
            !commandResult.success
          ) {
            throw new AppError(
              commandResult.stderr ||
                "Recursive delete failed.",
              500
            );
          }

          return {
            success: true,
          };
        }
      );

    await this.recordSuccess({
      serverId,
      currentUser,
      operation: "delete",
      path: safePath,
      message:
        "Path deleted recursively.",
    });

    return result;
  }

  /*
  -------------------------------------------------------
  COPY
  -------------------------------------------------------
  */

  async copy(
    serverId,
    source,
    destination,
    currentUser
  ) {
    const result =
      await this.withSSH(
        serverId,
        async (ssh) => {
          const commandResult =
            await ssh.exec(
              commands.copy(
                source,
                destination
              )
            );

          if (
            !commandResult.success
          ) {
            throw new AppError(
              commandResult.stderr ||
                "Copy failed.",
              500
            );
          }

          return {
            success: true,
          };
        }
      );

    await this.recordSuccess({
      serverId,
      currentUser,
      operation: "copy",
      path: source,
      target: destination,
      message:
        "Copied successfully.",
    });

    return result;
  }

  /*
  -------------------------------------------------------
  MOVE
  -------------------------------------------------------
  */

  async move(
    serverId,
    source,
    destination,
    currentUser
  ) {
    const safeSource =
      assertSafeDestructivePath(
        source
      );

    const safeDestination =
      assertSafeDestructivePath(
        destination
      );

    const result =
      await this.withSSH(
        serverId,
        async (ssh) => {
          const commandResult =
            await ssh.exec(
              commands.move(
                safeSource,
                safeDestination
              )
            );

          if (
            !commandResult.success
          ) {
            throw new AppError(
              commandResult.stderr ||
                "Move failed.",
              500
            );
          }

          return {
            success: true,
          };
        }
      );

    await this.recordSuccess({
      serverId,
      currentUser,
      operation: "move",
      path: safeSource,
      target: safeDestination,
      message:
        "Moved successfully.",
    });

    return result;
  }

  /*
  -------------------------------------------------------
  ZIP
  -------------------------------------------------------
  */

  async zip(
    serverId,
    source,
    archive,
    currentUser
  ) {
    const result =
      await this.withSSH(
        serverId,
        async (ssh) => {
          const commandResult =
            await ssh.exec(
              commands.zip(
                source,
                archive
              )
            );

          if (
            !commandResult.success
          ) {
            throw new AppError(
              commandResult.stderr ||
                "Archive creation failed.",
              500
            );
          }

          return {
            success: true,
            message:
              "Archive created successfully.",
          };
        }
      );

    await this.recordSuccess({
      serverId,
      currentUser,
      operation: "zip",
      path: source,
      target: archive,
      message:
        "Archive created successfully.",
    });

    return result;
  }

  /*
  -------------------------------------------------------
  UNZIP
  -------------------------------------------------------
  */

  async unzip(
    serverId,
    archive,
    destination,
    currentUser
  ) {
    const safeArchive =
      assertSafeDestructivePath(
        archive
      );

    const safeDestination =
      assertSafeDestructivePath(
        destination
      );

    const result =
      await this.withSSH(
        serverId,
        async (ssh) => {
          const commandResult =
            await ssh.exec(
              commands.unzip(
                safeArchive,
                safeDestination
              )
            );

          if (
            !commandResult.success
          ) {
            throw new AppError(
              commandResult.stderr ||
                "Archive extraction failed.",
              500
            );
          }

          return {
            success: true,
            message:
              "Archive extracted successfully.",
          };
        }
      );

    await this.recordSuccess({
      serverId,
      currentUser,
      operation: "unzip",
      path: safeArchive,
      target: safeDestination,
      message:
        "Archive extracted successfully.",
    });

    return result;
  }

  /*
  -------------------------------------------------------
  OPERATION HISTORY
  -------------------------------------------------------
  */

  async history(
    serverId,
    limit = 100
  ) {
    await this.getServer(serverId);

    const safeLimit = Math.min(
      Math.max(
        Number(limit) || 100,
        1
      ),
      500
    );

    return filesystemRepository.history(
      serverId,
      safeLimit
    );
  }

  /*
  -------------------------------------------------------
  PREVIEW
  -------------------------------------------------------
  */

  async preview(serverId, path) {
    const content =
      await this.read(
        serverId,
        path
      );

    return {
      path,

      preview:
        content.substring(
          0,
          50000
        ),
    };
  }

  /*
  -------------------------------------------------------
  TAIL LOG
  -------------------------------------------------------
  */

  async tail(
    serverId,
    path,
    handlers = {}
  ) {
    const {
      server,
      client,
    } = await this.getSSH(serverId);

    let released = false;

    const release = () => {
      if (released) {
        return;
      }

      released = true;

      sshPool.release(server._id);
    };

    try {
      const stream =
        await client.openStream(
          commands.tail(path),
          {
            ...handlers,

            onClose(result) {
              release();

              handlers.onClose?.(
                result
              );
            },

            onError(error) {
              handlers.onError?.(
                error
              );
            },
          }
        );

      stream.once(
        "error",
        release
      );

      return {
        stream,
        release,
      };
    } catch (error) {
      release();

      throw error;
    }
  }

  /*
  -------------------------------------------------------
  OPERATION HISTORY
  -------------------------------------------------------
  */

  async history(
    serverId,
    limit = 100
  ) {
    return filesystemRepository.history(
      serverId,
      limit
    );
  }


}

export default new FileSystemService();