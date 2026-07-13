import filesystemService from "../services/filesystem.service.js";

export default function filesystemSocket(io) {
  io.on("connection", (socket) => {
    let activeTail = null;

    /*
    -------------------------------------------------------
    STOP ACTIVE TAIL
    -------------------------------------------------------
    */

    const stopTail = () => {
      if (!activeTail) {
        return;
      }

      try {
        activeTail.stream.close?.();
      } catch {}

      try {
        activeTail.stream.end?.();
      } catch {}

      activeTail.release?.();

      activeTail = null;
    };

    /*
    -------------------------------------------------------
    UPLOAD
    -------------------------------------------------------
    */

    socket.on(
      "filesystem:upload",
      async (payload = {}) => {
        try {
          const result =
            await filesystemService.upload(
              payload.serverId,
              payload.localPath,
              payload.remotePath,
              (progress) => {
                socket.emit(
                  "filesystem:upload-progress",
                  progress
                );
              }
            );

          socket.emit(
            "filesystem:upload-complete",
            result
          );
        } catch (error) {
          socket.emit(
            "filesystem:error",
            {
              operation: "upload",
              message: error.message,
            }
          );
        }
      }
    );

    /*
    -------------------------------------------------------
    TAIL LOGS
    -------------------------------------------------------
    */

    socket.on(
      "filesystem:tail",
      async (payload = {}) => {
        try {
          stopTail();

          const {
            serverId,
            path,
          } = payload;

          if (!serverId || !path) {
            throw new Error(
              "serverId and path are required."
            );
          }

          activeTail =
            await filesystemService.tail(
              serverId,
              path,
              {
                onStdout(chunk) {
                  socket.emit(
                    "filesystem:tail-data",
                    chunk
                  );
                },

                onStderr(chunk) {
                  socket.emit(
                    "filesystem:tail-error",
                    chunk
                  );
                },

                onClose(result) {
                  activeTail = null;

                  socket.emit(
                    "filesystem:tail-complete",
                    result
                  );
                },

                onError(error) {
                  socket.emit(
                    "filesystem:error",
                    {
                      operation: "tail",
                      message:
                        error.message,
                    }
                  );
                },
              }
            );

          socket.emit(
            "filesystem:tail-started",
            {
              serverId,
              path,
            }
          );
        } catch (error) {
          socket.emit(
            "filesystem:error",
            {
              operation: "tail",
              message: error.message,
            }
          );
        }
      }
    );

    /*
    -------------------------------------------------------
    STOP TAIL
    -------------------------------------------------------
    */

    socket.on(
      "filesystem:tail-stop",
      () => {
        stopTail();

        socket.emit(
          "filesystem:tail-stopped"
        );
      }
    );

    /*
    -------------------------------------------------------
    DOWNLOAD
    -------------------------------------------------------
    */

    socket.on(
      "filesystem:download",
      async (payload = {}) => {
        try {
          const result =
            await filesystemService.download(
              payload.serverId,
              payload.remotePath,
              payload.localPath,
              (progress) => {
                socket.emit(
                  "filesystem:download-progress",
                  progress
                );
              }
            );

          socket.emit(
            "filesystem:download-complete",
            result
          );
        } catch (error) {
          socket.emit(
            "filesystem:error",
            {
              operation: "download",
              message: error.message,
            }
          );
        }
      }
    );

    /*
    -------------------------------------------------------
    SOCKET DISCONNECT
    -------------------------------------------------------
    */

    socket.on("disconnect", () => {
      stopTail();
    });
  });
}