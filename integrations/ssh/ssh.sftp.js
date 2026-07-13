class SFTPService {
  constructor(sftp) {
    this.sftp = sftp;
  }

  /*
  -------------------------------------------------------
  LIST DIRECTORY
  -------------------------------------------------------
  */

  list(path) {
    return new Promise((resolve, reject) => {
      this.sftp.readdir(
        path,
        (error, list) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(
            list.map((item) => {
              const mode =
                item.attrs.mode || 0;

              return {
                name: item.filename,

                size:
                  item.attrs.size || 0,

                permissions: mode,

                modifiedAt:
                  item.attrs.mtime,

                accessedAt:
                  item.attrs.atime,

                isDirectory:
                  (mode & 0o170000) ===
                  0o040000,
              };
            })
          );
        }
      );
    });
  }

  /*
  -------------------------------------------------------
  STAT
  -------------------------------------------------------
  */

  stat(path) {
    return new Promise((resolve, reject) => {
      this.sftp.stat(
        path,
        (error, stats) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(stats);
        }
      );
    });
  }

  /*
  -------------------------------------------------------
  READ FILE
  -------------------------------------------------------
  */

  read(path) {
    return new Promise((resolve, reject) => {
      this.sftp.readFile(
        path,
        (error, data) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(data.toString());
        }
      );
    });
  }

  /*
  -------------------------------------------------------
  WRITE FILE
  -------------------------------------------------------
  */

  write(path, content) {
    return new Promise((resolve, reject) => {
      this.sftp.writeFile(
        path,
        content,
        (error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(true);
        }
      );
    });
  }

  /*
  -------------------------------------------------------
  UPLOAD
  -------------------------------------------------------
  */

  upload(
    localPath,
    remotePath,
    onProgress = () => {}
  ) {
    return new Promise((resolve, reject) => {
      this.sftp.fastPut(
        localPath,
        remotePath,
        {
          step(
            transferred,
            chunk,
            total
          ) {
            try {
              onProgress({
                transferred,
                chunk,
                total,

                percentage: total
                  ? Math.round(
                      (
                        transferred *
                        100
                      ) / total
                    )
                  : 0,
              });
            } catch {
              // Progress listener errors
              // must not stop upload.
            }
          },
        },
        (error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(true);
        }
      );
    });
  }

  /*
  -------------------------------------------------------
  DOWNLOAD
  -------------------------------------------------------
  */

  download(
    remotePath,
    localPath,
    onProgress = () => {}
  ) {
    return new Promise((resolve, reject) => {
      this.sftp.fastGet(
        remotePath,
        localPath,
        {
          step(
            transferred,
            chunk,
            total
          ) {
            try {
              onProgress({
                transferred,
                chunk,
                total,

                percentage: total
                  ? Math.round(
                      (
                        transferred *
                        100
                      ) / total
                    )
                  : 0,
              });
            } catch {
              // Progress listener errors
              // must not stop download.
            }
          },
        },
        (error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(true);
        }
      );
    });
  }

  /*
  -------------------------------------------------------
  CREATE DIRECTORY
  -------------------------------------------------------
  */

  mkdir(path) {
    return new Promise((resolve, reject) => {
      this.sftp.mkdir(
        path,
        (error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(true);
        }
      );
    });
  }

  /*
  -------------------------------------------------------
  RENAME
  -------------------------------------------------------
  */

  rename(oldPath, newPath) {
    return new Promise((resolve, reject) => {
      this.sftp.rename(
        oldPath,
        newPath,
        (error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(true);
        }
      );
    });
  }

  /*
  -------------------------------------------------------
  DELETE FILE
  -------------------------------------------------------
  */

  delete(path) {
    return new Promise((resolve, reject) => {
      this.sftp.unlink(
        path,
        (error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(true);
        }
      );
    });
  }

  /*
  -------------------------------------------------------
  REMOVE DIRECTORY
  -------------------------------------------------------
  */

  rmdir(path) {
    return new Promise((resolve, reject) => {
      this.sftp.rmdir(
        path,
        (error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(true);
        }
      );
    });
  }

  /*
  -------------------------------------------------------
  CHANGE PERMISSIONS
  -------------------------------------------------------
  */

  chmod(path, mode) {
    return new Promise((resolve, reject) => {
      this.sftp.chmod(
        path,
        mode,
        (error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(true);
        }
      );
    });
  }

  /*
  -------------------------------------------------------
  CLOSE SFTP SESSION
  -------------------------------------------------------
  */

  close() {
    if (!this.sftp) {
      return;
    }

    try {
      this.sftp.end();
    } catch {
      // Session may already be closed.
    }
  }
}

export default SFTPService;