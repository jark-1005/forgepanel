// pm2.helpers.js

import constants from "../constants/pm2.constants.js";

function isValidAppName(appName) {
  return typeof appName === "string" && constants.APP_NAME_REGEX.test(appName);
}

/**
 * Converts the raw `pm2 jlist` output (JSON string or already-parsed array)
 * into a slim, front-end-friendly process list.
 */
function parseProcessList(jlistOutput) {
  try {
    const list =
      typeof jlistOutput === "string" ? JSON.parse(jlistOutput) : jlistOutput;

    if (!Array.isArray(list)) return [];

    return list.map((proc) => ({
      name: proc.name,
      pid: proc.pid,
      status: proc.pm2_env?.status,
      cpu: proc.monit?.cpu,
      memory: proc.monit?.memory,
      uptime: proc.pm2_env?.pm_uptime,
      restarts: proc.pm2_env?.restart_time,
    }));
  } catch {
    return [];
  }
}

function formatBytes(bytes) {
  if (!bytes) return "0 B";

  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let i = 0;

  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }

  return `${value.toFixed(2)} ${units[i]}`;
}

export default { isValidAppName, parseProcessList, formatBytes };
