import {
  startSslHealthWorker,
  stopSslHealthWorker,
} from "../workers/ssl-health.worker.js";

let shutdownHandlersRegistered =
  false;

function registerShutdownHandlers() {
  if (
    shutdownHandlersRegistered
  ) {
    return;
  }

  shutdownHandlersRegistered =
    true;

  const shutdown =
    (signal) => {
      console.log(
        `[SSL HEALTH] Received ${signal}. Stopping worker...`
      );

      stopSslHealthWorker();
    };

  process.once(
    "SIGTERM",
    () => {
      shutdown(
        "SIGTERM"
      );
    }
  );

  process.once(
    "SIGINT",
    () => {
      shutdown(
        "SIGINT"
      );
    }
  );
}

export default function initializeSslHealth() {
  startSslHealthWorker();

  registerShutdownHandlers();
}