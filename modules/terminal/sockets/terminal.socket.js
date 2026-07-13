import terminalService from "../services/terminal.service.js";

export default function terminalSocket(io) {
  io.on("connection", (socket) => {
    let sessionId = null;

    /*
    -------------------------------------------------------
    CONNECT
    -------------------------------------------------------
    */

    socket.on(
      "terminal:connect",
      async ({ serverId }) => {
        try {
          sessionId = socket.id;

          const shell =
            await terminalService.connect(
              serverId,
              sessionId
            );

          shell.on("data", (data) => {
            socket.emit(
              "terminal:output",
              data.toString()
            );
          });

          shell.stderr?.on("data", (data) => {
            socket.emit(
              "terminal:error",
              data.toString()
            );
          });

          socket.emit(
            "terminal:connected"
          );
        } catch (error) {
          socket.emit(
            "terminal:error",
            error.message
          );
        }
      }
    );

    /*
    -------------------------------------------------------
    INPUT
    -------------------------------------------------------
    */

    socket.on(
      "terminal:input",
      (input) => {
        terminalService.write(
          sessionId,
          input
        );
      }
    );

    /*
    -------------------------------------------------------
    RESIZE
    -------------------------------------------------------
    */

    socket.on(
      "terminal:resize",
      ({ cols, rows }) => {
        terminalService.resize(
          sessionId,
          cols,
          rows
        );
      }
    );

    /*
    -------------------------------------------------------
    DISCONNECT
    -------------------------------------------------------
    */

    socket.on("disconnect", () => {
      terminalService.disconnect(
        sessionId
      );
    });
  });
}