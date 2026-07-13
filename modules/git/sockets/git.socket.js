import gitEvents from "../events/git.events.js";

export default function gitSocket(
  io
) {
  /*
  -------------------------------------------------------
  SOCKET CONNECTION
  -------------------------------------------------------
  */

  io.on(
    "connection",
    (socket) => {
      /*
      -------------------------------------------------------
      JOIN SERVER ROOM
      -------------------------------------------------------
      */

      socket.on(
        "git:join-server",
        ({ serverId } = {}) => {
          if (!serverId) {
            return;
          }

          socket.join(
            `git:server:${serverId}`
          );
        }
      );

      /*
      -------------------------------------------------------
      LEAVE SERVER ROOM
      -------------------------------------------------------
      */

      socket.on(
        "git:leave-server",
        ({ serverId } = {}) => {
          if (!serverId) {
            return;
          }

          socket.leave(
            `git:server:${serverId}`
          );
        }
      );

      /*
      -------------------------------------------------------
      JOIN PROJECT ROOM
      -------------------------------------------------------
      */

      socket.on(
        "git:join-project",
        ({ projectId } = {}) => {
          if (!projectId) {
            return;
          }

          socket.join(
            `git:project:${projectId}`
          );
        }
      );

      /*
      -------------------------------------------------------
      LEAVE PROJECT ROOM
      -------------------------------------------------------
      */

      socket.on(
        "git:leave-project",
        ({ projectId } = {}) => {
          if (!projectId) {
            return;
          }

          socket.leave(
            `git:project:${projectId}`
          );
        }
      );
    }
  );

  /*
  -------------------------------------------------------
  GIT STARTED
  -------------------------------------------------------
  */

  gitEvents.on(
    "git:started",
    (data) => {
      emitGitEvent(
        io,
        "git:started",
        data
      );
    }
  );

  /*
  -------------------------------------------------------
  GIT STDOUT
  -------------------------------------------------------
  */

  gitEvents.on(
    "git:stdout",
    (data) => {
      emitGitEvent(
        io,
        "git:stdout",
        data
      );
    }
  );

  /*
  -------------------------------------------------------
  GIT STDERR
  -------------------------------------------------------
  */

  gitEvents.on(
    "git:stderr",
    (data) => {
      emitGitEvent(
        io,
        "git:stderr",
        data
      );
    }
  );

  /*
  -------------------------------------------------------
  GIT COMPLETED
  -------------------------------------------------------
  */

  gitEvents.on(
    "git:completed",
    (data) => {
      emitGitEvent(
        io,
        "git:completed",
        data
      );
    }
  );

  /*
  -------------------------------------------------------
  GIT FAILED
  -------------------------------------------------------
  */

  gitEvents.on(
    "git:failed",
    (data) => {
      emitGitEvent(
        io,
        "git:failed",
        data
      );
    }
  );
}

/*
-------------------------------------------------------
EMIT GIT EVENT
-------------------------------------------------------
*/

function emitGitEvent(
  io,
  event,
  data
) {
  const emittedRooms =
    new Set();

  if (data?.serverId) {
    const room =
      `git:server:${data.serverId}`;

    emittedRooms.add(
      room
    );

    io
      .to(room)
      .emit(
        event,
        data
      );
  }

  if (data?.projectId) {
    const room =
      `git:project:${data.projectId}`;

    if (
      !emittedRooms.has(
        room
      )
    ) {
      io
        .to(room)
        .emit(
          event,
          data
        );
    }
  }
}