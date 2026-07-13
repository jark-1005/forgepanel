import sslRenewalConfig from "../config/ssl-renewal.config.js";

import {
  scanAndRenewCertificates,
} from "../services/ssl-renewal.service.js";

let scanTimer = null;
let startupTimer = null;

let workerStarted = false;
let scanRunning = false;

async function runRenewalScan() {
  if (scanRunning) {
    console.log(
      "[SSL RENEWAL] Scan already running. Skipping overlapping scan."
    );

    return;
  }

  scanRunning = true;

  const startedAt = new Date();

  console.log(
    `[SSL RENEWAL] Scan started at ${startedAt.toISOString()}`
  );

  try {
    const result = await scanAndRenewCertificates();

    console.log(
      `[SSL RENEWAL] Scan complete | ` +
        `Scanned: ${result.scanned} | ` +
        `Eligible: ${result.eligible} | ` +
        `Succeeded: ${result.succeeded} | ` +
        `Failed: ${result.failed}`
    );
  } catch (error) {
    console.error(
      `[SSL RENEWAL] Scan failed: ${error.message}`
    );
  } finally {
    scanRunning = false;

    console.log(
      `[SSL RENEWAL] Next scan scheduled in ${sslRenewalConfig.scanIntervalMs}ms`
    );
  }
}

export function startSslRenewalWorker() {
  if (workerStarted) {
    console.log(
      "[SSL RENEWAL] Worker already started"
    );

    return;
  }

  if (!sslRenewalConfig.enabled) {
    console.log(
      "[SSL RENEWAL] Worker disabled"
    );

    return;
  }

  workerStarted = true;

  console.log("[SSL RENEWAL] Worker started");

  console.log(
    `[SSL RENEWAL] Renewal threshold: ${sslRenewalConfig.renewBeforeDays} days`
  );

  console.log(
    `[SSL RENEWAL] Concurrency: ${sslRenewalConfig.concurrency}`
  );

  console.log(
    `[SSL RENEWAL] First scan in ${sslRenewalConfig.startupDelayMs}ms`
  );

  startupTimer = setTimeout(() => {
    startupTimer = null;

    void runRenewalScan();

    scanTimer = setInterval(() => {
      void runRenewalScan();
    }, sslRenewalConfig.scanIntervalMs);
  }, sslRenewalConfig.startupDelayMs);
}

export function stopSslRenewalWorker() {
  if (startupTimer) {
    clearTimeout(startupTimer);
    startupTimer = null;
  }

  if (scanTimer) {
    clearInterval(scanTimer);
    scanTimer = null;
  }

  workerStarted = false;

  console.log("[SSL RENEWAL] Worker stopped");
}

export function getSslRenewalWorkerState() {
  return {
    started: workerStarted,
    scanRunning,
    enabled: sslRenewalConfig.enabled,
    scanIntervalMs: sslRenewalConfig.scanIntervalMs,
    renewBeforeDays: sslRenewalConfig.renewBeforeDays,
    concurrency: sslRenewalConfig.concurrency,
    startupDelayMs: sslRenewalConfig.startupDelayMs,
  };
}

export {
  runRenewalScan,
};