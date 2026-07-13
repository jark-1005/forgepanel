import path from "node:path";

import AppError from "../../../utils/AppError.js";

/*
-------------------------------------------------------
NORMALIZE REMOTE PATH
-------------------------------------------------------
*/

export function normalizeRemotePath(
  targetPath
) {
  if (
    typeof targetPath !== "string" ||
    targetPath.trim() === ""
  ) {
    throw new AppError(
      "Filesystem path is required.",
      400
    );
  }

  return path.posix.normalize(
    targetPath.trim()
  );
}

/*
-------------------------------------------------------
PROTECTED SYSTEM PATHS
-------------------------------------------------------
*/

const PROTECTED_PATHS = new Set([
  "/",
  "/bin",
  "/boot",
  "/dev",
  "/etc",
  "/lib",
  "/lib64",
  "/proc",
  "/root",
  "/run",
  "/sbin",
  "/sys",
  "/usr",
  "/var",
]);

/*
-------------------------------------------------------
ASSERT DESTRUCTIVE PATH
-------------------------------------------------------
*/

export function assertSafeDestructivePath(
  targetPath
) {
  const normalized =
    normalizeRemotePath(targetPath);

  if (
    PROTECTED_PATHS.has(normalized)
  ) {
    throw new AppError(
      `Operation is not allowed on protected path: ${normalized}`,
      403
    );
  }

  return normalized;
}