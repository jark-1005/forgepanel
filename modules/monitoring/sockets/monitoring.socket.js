import monitoringService from "../services/monitoring.service.js";

export default function monitoringSocket(io) {
  io.on("connection", (socket) => {
    let interval = null;

    /*
    -------------------------------------------------------
    START LIVE MONITORING
    -------------------------------------------------------
    */

    socket.on(
      "monitoring:start",
      async ({ serverId, intervalMs = 5000 }) => {
        if (interval) {
          clearInterval(interval);
        }

        const sendMetrics = async () => {
          try {
            const metrics =
              await monitoringService.collect(
                serverId
              );

            socket.emit(
              "monitoring:update",
              metrics
            );
          } catch (error) {
            socket.emit(
              "monitoring:error",
              error.message
            );
          }
        };

        await sendMetrics();

        interval = setInterval(
          sendMetrics,
          intervalMs
        );
      }
    );

    /*
    -------------------------------------------------------
    STOP LIVE MONITORING
    -------------------------------------------------------
    */

    socket.on("monitoring:stop", () => {
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
    });

    /*
    -------------------------------------------------------
    DISCONNECT
    -------------------------------------------------------
    */

    socket.on("disconnect", () => {
      if (interval) {
        clearInterval(interval);
      }
    });
  });
}