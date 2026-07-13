import backupsRepository from "../repositories/backups.repository.js";

export default function backupsSocket(io) {
  io.on("connection", (socket) => {
    /*
    ------------------------------------------
    JOIN PROJECT ROOM
    ------------------------------------------
    */

    socket.on(
      "backups:join",
      ({ projectId }) => {
        socket.join(`backups:${projectId}`);
      }
    );

    /*
    ------------------------------------------
    LEAVE PROJECT ROOM
    ------------------------------------------
    */

    socket.on(
      "backups:leave",
      ({ projectId }) => {
        socket.leave(`backups:${projectId}`);
      }
    );

    /*
    ------------------------------------------
    GET LATEST BACKUPS
    ------------------------------------------
    */

    socket.on(
      "backups:list",
      async ({ projectId }) => {
        const backups =
          await backupsRepository.findByProject(
            projectId
          );

        socket.emit(
          "backups:list",
          backups
        );
      }
    );
  });
}