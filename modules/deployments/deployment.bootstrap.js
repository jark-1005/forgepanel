import deploymentReconciliationService from "./services/deployment-reconciliation.service.js";

import deploymentQueue from "./queue/deployment.queue.js";

/* -------------------------------------------------------
 * DEPLOYMENT BOOTSTRAP
 * ----------------------------------------------------- */

export default async function deploymentBootstrap() {
  const bootstrapResult = {
    success:
      true,

    reconciliation:
      null,

    queue:
      null,
  };

  /* -------------------------------------------------------
   * START DEPLOYMENT RECONCILIATION
   * ----------------------------------------------------- */

  try {
    console.log(
      "Starting deployment reconciliation..."
    );

    const reconciliationResult =
      await deploymentReconciliationService
        .reconcileAll();

    bootstrapResult.reconciliation =
      reconciliationResult;

    console.log(
      `Deployment reconciliation completed. Checked ${
        reconciliationResult?.checked ||
        0
      } deployments.`
    );
  } catch (error) {
    console.error(
      "Deployment reconciliation failed:",
      error
    );

    bootstrapResult.success =
      false;

    bootstrapResult.reconciliation = {
      success:
        false,

      error:
        error?.message ||
        "Deployment reconciliation failed.",
    };
  }

  /* -------------------------------------------------------
   * START DEPLOYMENT QUEUE PROCESSING
   * ----------------------------------------------------- */

  try {
    console.log(
      "Starting deployment queue processing..."
    );

    await deploymentQueue.process();

    bootstrapResult.queue = {
      success:
        true,

      stats:
        deploymentQueue.getStats(),
    };

    console.log(
      "Deployment queue processing started."
    );
  } catch (error) {
    console.error(
      "Deployment queue startup failed:",
      error
    );

    bootstrapResult.success =
      false;

    bootstrapResult.queue = {
      success:
        false,

      error:
        error?.message ||
        "Deployment queue startup failed.",
    };
  }

  /* -------------------------------------------------------
   * BOOTSTRAP COMPLETE
   * ----------------------------------------------------- */

  return bootstrapResult;
}