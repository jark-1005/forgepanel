import {
  scanSslHealth,
} from "../services/ssl-health.service.js";

import sslHealthConfig from "../config/ssl-health.config.js";

let scanTimer =
  null;

let startupTimer =
  null;

let workerStarted =
  false;

let scanRunning =
  false;

/*
|--------------------------------------------------------------------------
| SCHEDULE NEXT SCAN
|--------------------------------------------------------------------------
*/

function scheduleNextScan() {
  if (
    !workerStarted
  ) {
    return;
  }

  scanTimer =
    setTimeout(
      runHealthScan,
      sslHealthConfig.scanIntervalMs
    );

  console.log(
    `[SSL HEALTH] Next scan scheduled in ${sslHealthConfig.scanIntervalMs}ms`
  );
}

/*
|--------------------------------------------------------------------------
| RUN HEALTH SCAN
|--------------------------------------------------------------------------
*/

async function runHealthScan() {
  if (
    !workerStarted
  ) {
    return;
  }

  /*
  |--------------------------------------------------------------------------
  | PREVENT OVERLAPPING SCANS
  |--------------------------------------------------------------------------
  */

  if (
    scanRunning
  ) {
    console.warn(
      "[SSL HEALTH] Previous scan is still running. Skipping overlapping scan."
    );

    scheduleNextScan();

    return;
  }

  scanRunning =
    true;

  const startedAt =
    new Date();

  console.log(
    `[SSL HEALTH] Scan started at ${startedAt.toISOString()}`
  );

  try {
    const result =
      await scanSslHealth();

    console.log(
      [
        "[SSL HEALTH] Scan complete",
        `Scanned: ${result.scanned}`,
        `Healthy: ${result.healthy}`,
        `Drifted: ${result.drifted}`,
        `Failed: ${result.failed}`,
      ].join(
        " | "
      )
    );
  } catch (error) {
    console.error(
      `[SSL HEALTH] Scan failed: ${error?.message || "Unknown SSL health error."}`
    );
  } finally {
    scanRunning =
      false;

    if (
      workerStarted
    ) {
      scheduleNextScan();
    }
  }
}

/*
|--------------------------------------------------------------------------
| START SSL HEALTH WORKER
|--------------------------------------------------------------------------
*/

export function startSslHealthWorker() {
  if (
    workerStarted
  ) {
    console.warn(
      "[SSL HEALTH] Worker already started"
    );

    return;
  }

  if (
    !sslHealthConfig.enabled
  ) {
    console.log(
      "[SSL HEALTH] Worker disabled"
    );

    return;
  }

  workerStarted =
    true;

  console.log(
    "[SSL HEALTH] Worker started"
  );

  console.log(
    `[SSL HEALTH] Scan interval: ${sslHealthConfig.scanIntervalMs}ms`
  );

  console.log(
    `[SSL HEALTH] Concurrency: ${sslHealthConfig.concurrency}`
  );

  console.log(
    `[SSL HEALTH] First scan in ${sslHealthConfig.startupDelayMs}ms`
  );

  startupTimer =
    setTimeout(
      runHealthScan,
      sslHealthConfig.startupDelayMs
    );
}

/*
|--------------------------------------------------------------------------
| STOP SSL HEALTH WORKER
|--------------------------------------------------------------------------
*/

export function stopSslHealthWorker() {
  if (
    !workerStarted
  ) {
    return;
  }

  workerStarted =
    false;

  if (
    startupTimer
  ) {
    clearTimeout(
      startupTimer
    );

    startupTimer =
      null;
  }

  if (
    scanTimer
  ) {
    clearTimeout(
      scanTimer
    );

    scanTimer =
      null;
  }

  console.log(
    "[SSL HEALTH] Worker stopped"
  );
}

/*
|--------------------------------------------------------------------------
| WORKER STATE
|--------------------------------------------------------------------------
*/

export function getSslHealthWorkerState() {
  return {
    started:
      workerStarted,

    scanRunning,

    enabled:
      sslHealthConfig.enabled,

    scanIntervalMs:
      sslHealthConfig.scanIntervalMs,

    concurrency:
      sslHealthConfig.concurrency,

    startupDelayMs:
      sslHealthConfig.startupDelayMs,
  };
}

export {
  runHealthScan,
};