import projectHealthMonitorJob from "../jobs/project-health-monitor.job.js";

import projectHealthMonitorConfig from "../config/project-health-monitor.config.js";

/* -------------------------------------------------------
 * PROJECT HEALTH MONITOR INITIALIZER
 * ----------------------------------------------------- */

let monitorTimer = null;

/* -------------------------------------------------------
 * START PROJECT HEALTH MONITOR
 * ----------------------------------------------------- */

export const startProjectHealthMonitor = () => {
  if (monitorTimer) {
    return;
  }

  console.log(
    `[PROJECT HEALTH MONITOR] Starting with interval ${projectHealthMonitorConfig.intervalMs}ms.`
  );

  projectHealthMonitorJob.run();

  monitorTimer = setInterval(
    () => {
      projectHealthMonitorJob.run();
    },
    projectHealthMonitorConfig.intervalMs
  );

  monitorTimer.unref?.();
};

/* -------------------------------------------------------
 * STOP PROJECT HEALTH MONITOR
 * ----------------------------------------------------- */

export const stopProjectHealthMonitor = () => {
  if (!monitorTimer) {
    return;
  }

  clearInterval(monitorTimer);

  monitorTimer = null;

  console.log(
    "[PROJECT HEALTH MONITOR] Stopped."
  );
};