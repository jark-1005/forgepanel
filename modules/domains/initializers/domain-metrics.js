import domainMetricsConfig from "../config/domain-metrics.config.js";

import {
  cleanupExpiredDomainMetrics,
  resumeDomainMetricsWorker,
  runDomainMetricsWorker,
  stopDomainMetricsWorker,
} from "../workers/domain-metrics.worker.js";

/*
|--------------------------------------------------------------------------
| DOMAIN METRICS INITIALIZER STATE
|--------------------------------------------------------------------------
|
| The initializer owns worker scheduling.
|
| Only one metrics timer may exist inside one ForgePanel process.
|
*/

let workerTimer = null;
let cleanupTimer = null;
let initialized = false;
let shuttingDown = false;

/*
|--------------------------------------------------------------------------
| CLEANUP INTERVAL
|--------------------------------------------------------------------------
|
| Retention cleanup runs every six hours.
|
| Cleanup does not need to run on every 15-second traffic collection cycle.
|
*/

const CLEANUP_INTERVAL_MS =
  6 * 60 * 60 * 1000;

/*
|--------------------------------------------------------------------------
| SAFE WORKER EXECUTION
|--------------------------------------------------------------------------
|
| Background worker failures are logged and isolated.
|
| A single failed Nginx read or MongoDB operation MUST NOT terminate the
| ForgePanel API process.
|
*/

const executeWorkerSafely = async () => {
  try {
    const result =
      await runDomainMetricsWorker();

    if (
      result?.unavailable &&
      process.env.NODE_ENV !==
        "production"
    ) {
      console.warn(
        `[Domain Metrics] ${result.reason}`
      );
    }
  } catch (error) {
    console.error(
      "[Domain Metrics] Worker failed:",
      error
    );
  }
};

/*
|--------------------------------------------------------------------------
| SAFE RETENTION CLEANUP
|--------------------------------------------------------------------------
*/

const executeCleanupSafely = async () => {
  try {
    const result =
      await cleanupExpiredDomainMetrics();

    if (
      process.env.NODE_ENV !==
      "production"
    ) {
      console.info(
        "[Domain Metrics] Retention cleanup:",
        result
      );
    }
  } catch (error) {
    console.error(
      "[Domain Metrics] Retention cleanup failed:",
      error
    );
  }
};

/*
|--------------------------------------------------------------------------
| INITIALIZE DOMAIN METRICS
|--------------------------------------------------------------------------
*/

export const initializeDomainMetrics =
  async () => {
    if (initialized) {
      return {
        initialized: true,
        alreadyInitialized: true,
      };
    }

    initialized = true;
    shuttingDown = false;

    resumeDomainMetricsWorker();

    if (
      !domainMetricsConfig.workerEnabled
    ) {
      return {
        initialized: true,
        workerEnabled: false,
      };
    }

    /*
    |--------------------------------------------------------------------------
    | INITIAL COLLECTION
    |--------------------------------------------------------------------------
    |
    | Run once immediately so ForgePanel does not wait for the first timer
    | interval before processing existing traffic.
    |
    */

    await executeWorkerSafely();

    /*
    |--------------------------------------------------------------------------
    | INITIAL RETENTION CLEANUP
    |--------------------------------------------------------------------------
    */

    await executeCleanupSafely();

    /*
    |--------------------------------------------------------------------------
    | WORKER TIMER
    |--------------------------------------------------------------------------
    */

    workerTimer = setInterval(
      () => {
        if (shuttingDown) {
          return;
        }

        void executeWorkerSafely();
      },
      domainMetricsConfig.workerIntervalMs
    );

    /*
    |--------------------------------------------------------------------------
    | RETENTION TIMER
    |--------------------------------------------------------------------------
    */

    cleanupTimer = setInterval(
      () => {
        if (shuttingDown) {
          return;
        }

        void executeCleanupSafely();
      },
      CLEANUP_INTERVAL_MS
    );

    /*
    |--------------------------------------------------------------------------
    | TIMER UNREF
    |--------------------------------------------------------------------------
    |
    | Timers must not independently keep the Node.js process alive.
    |
    */

    workerTimer.unref?.();
    cleanupTimer.unref?.();

    return {
      initialized: true,
      workerEnabled: true,

      workerIntervalMs:
        domainMetricsConfig.workerIntervalMs,

      cleanupIntervalMs:
        CLEANUP_INTERVAL_MS,
    };
  };

/*
|--------------------------------------------------------------------------
| SHUTDOWN DOMAIN METRICS
|--------------------------------------------------------------------------
|
| Stops new scheduled work.
|
| An already-running collection cycle is allowed to complete naturally.
|
*/

export const shutdownDomainMetrics =
  async () => {
    if (!initialized) {
      return {
        shutdown: true,
        wasInitialized: false,
      };
    }

    shuttingDown = true;

    stopDomainMetricsWorker();

    if (workerTimer) {
      clearInterval(workerTimer);
      workerTimer = null;
    }

    if (cleanupTimer) {
      clearInterval(cleanupTimer);
      cleanupTimer = null;
    }

    initialized = false;

    return {
      shutdown: true,
      wasInitialized: true,
    };
  };

/*
|--------------------------------------------------------------------------
| DOMAIN METRICS INITIALIZER STATE
|--------------------------------------------------------------------------
*/

export const getDomainMetricsInitializerState =
  () => ({
    initialized,
    shuttingDown,

    workerScheduled:
      workerTimer !== null,

    cleanupScheduled:
      cleanupTimer !== null,

    workerEnabled:
      domainMetricsConfig.workerEnabled,
  });