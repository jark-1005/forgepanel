import http from "http";

import app from "./app.js";

import env from "./config/env.js";

import connectDatabase from "./config/database.js";

import initializeSocket from "./config/socket.js";

import initializeSslRenewal from "./modules/ssl/config/ssl-renewal.js";

import initializeSslHealth from "./modules/ssl/config/ssl-health.js";

import deploymentBootstrap from "./modules/deployments/deployment.bootstrap.js";

import monitoringJob from "./modules/monitoring/jobs/monitoring.job.js";

import "./modules/domains/listeners/domain-activity.listener.js";

import initializeDomainHealth from "./modules/domains/initializers/domain-health.js";

import {
  initializeDomainMetrics,
  shutdownDomainMetrics,
} from "./modules/domains/initializers/domain-metrics.js";

import {
  startProjectHealthMonitor,
  stopProjectHealthMonitor,
} from "./modules/projects/initializers/project-health-monitor.js";

import {
  logger,
} from "./utils/logger.js";

/*
|--------------------------------------------------------------------------
| SERVER RUNTIME STATE
|--------------------------------------------------------------------------
*/

let httpServer = null;

let shuttingDown = false;

/*
|--------------------------------------------------------------------------
| GRACEFUL SHUTDOWN
|--------------------------------------------------------------------------
*/

const shutdownServer =
  async (
    signal
  ) => {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;

    logger.info(
      `[ForgePanel] ${signal} received. Shutting down.`
    );

    /*
    |--------------------------------------------------------------------------
    | STOP PROJECT HEALTH MONITOR
    |--------------------------------------------------------------------------
    */

    try {
      stopProjectHealthMonitor();
    } catch (error) {
      logger.error(
        `[Project Health Monitor] Shutdown failed: ${error.message}`
      );
    }

    /*
    |--------------------------------------------------------------------------
    | STOP DOMAIN METRICS SCHEDULING
    |--------------------------------------------------------------------------
    */

    try {
      await shutdownDomainMetrics();
    } catch (error) {
      logger.error(
        `[Domain Metrics] Shutdown failed: ${error.message}`
      );
    }

    /*
    |--------------------------------------------------------------------------
    | CLOSE HTTP SERVER
    |--------------------------------------------------------------------------
    */

    if (!httpServer) {
      process.exit(0);

      return;
    }

    httpServer.close(
      (error) => {
        if (error) {
          logger.error(
            `[ForgePanel] HTTP shutdown failed: ${error.message}`
          );

          process.exit(1);

          return;
        }

        logger.success(
          "ForgePanel stopped successfully."
        );

        process.exit(0);
      }
    );

    /*
    |--------------------------------------------------------------------------
    | FORCE SHUTDOWN SAFETY
    |--------------------------------------------------------------------------
    |
    | Prevent an unhealthy SSH/socket operation from blocking deployment
    | shutdown forever.
    |
    */

    const forceShutdownTimer =
      setTimeout(
        () => {
          logger.error(
            "[ForgePanel] Graceful shutdown timed out."
          );

          process.exit(1);
        },
        15000
      );

    forceShutdownTimer.unref?.();
  };

/*
|--------------------------------------------------------------------------
| START FORGEPANEL
|--------------------------------------------------------------------------
*/

const startServer =
  async () => {
    try {
      /*
      -------------------------------------------------------
      DATABASE
      -------------------------------------------------------
      */

      await connectDatabase();

      /*
      -------------------------------------------------------
      PROJECT HEALTH MONITOR
      -------------------------------------------------------
      */

      startProjectHealthMonitor();

      /*
      -------------------------------------------------------
      HTTP SERVER
      -------------------------------------------------------
      */

      httpServer =
        http.createServer(
          app
        );

      /*
      -------------------------------------------------------
      SOCKET.IO
      -------------------------------------------------------
      */

      initializeSocket(
        httpServer
      );

      /*
      -------------------------------------------------------
      BACKGROUND JOBS
      -------------------------------------------------------
      */

      monitoringJob.start();

      /*
      -------------------------------------------------------
      SSL AUTO RENEWAL
      -------------------------------------------------------
      */

      initializeSslRenewal();

      /*
      -------------------------------------------------------
      SSL HEALTH RECONCILIATION
      -------------------------------------------------------
      */

      initializeSslHealth();

      /*
      -------------------------------------------------------
      DOMAIN RUNTIME HEALTH RECONCILIATION
      -------------------------------------------------------
      */

      initializeDomainHealth();

      /*
      -------------------------------------------------------
      DOMAIN TRAFFIC METRICS
      -------------------------------------------------------
      */

      await initializeDomainMetrics();

      /*
      -------------------------------------------------------
      DEPLOYMENT BOOTSTRAP
      -------------------------------------------------------
      */

      await deploymentBootstrap();

      /*
      -------------------------------------------------------
      START SERVER
      -------------------------------------------------------
      */

      httpServer.listen(
        env.PORT,
        () => {
          logger.success(
            `🚀 ForgePanel running on http://localhost:${env.PORT}`
          );
        }
      );
    } catch (error) {
      logger.error(
        error.message
      );

      try {
        await shutdownDomainMetrics();
      } catch (
        shutdownError
      ) {
        logger.error(
          `[Domain Metrics] Startup rollback failed: ${shutdownError.message}`
        );
      }

      try {
        stopProjectHealthMonitor();
      } catch (
        shutdownError
      ) {
        logger.error(
          `[Project Health Monitor] Startup rollback failed: ${shutdownError.message}`
        );
      }

      process.exit(
        1
      );
    }
  };

/*
|--------------------------------------------------------------------------
| PROCESS SIGNALS
|--------------------------------------------------------------------------
*/

process.once(
  "SIGTERM",
  () => {
    void shutdownServer(
      "SIGTERM"
    );
  }
);

process.once(
  "SIGINT",
  () => {
    void shutdownServer(
      "SIGINT"
    );
  }
);

/*
|--------------------------------------------------------------------------
| START
|--------------------------------------------------------------------------
*/

startServer();