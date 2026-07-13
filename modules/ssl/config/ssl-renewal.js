import {
  startSslRenewalWorker,
  stopSslRenewalWorker,
} from "../workers/ssl-renewal.worker.js";

let shutdownHandlersRegistered = false;

function registerShutdownHandlers() {
  if (shutdownHandlersRegistered) {
    return;
  }

  shutdownHandlersRegistered = true;

  const shutdown = (signal) => {
    console.log(
      `[SSL RENEWAL] Received ${signal}. Stopping worker...`
    );

    stopSslRenewalWorker();
  };

  process.once("SIGTERM", () => {
    shutdown("SIGTERM");
  });

  process.once("SIGINT", () => {
    shutdown("SIGINT");
  });
}

export default function initializeSslRenewal() {
  startSslRenewalWorker();

  registerShutdownHandlers();
}