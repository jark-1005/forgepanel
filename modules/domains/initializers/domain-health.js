
import domainHealthWorker from "../workers/domain-health.worker.js";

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
        `[DOMAIN HEALTH] Received ${signal}. Stopping worker...`
      );

      domainHealthWorker.stop();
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

export default function initializeDomainHealth() {
  domainHealthWorker.start();

  registerShutdownHandlers();
}

