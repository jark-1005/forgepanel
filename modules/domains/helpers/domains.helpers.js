import mongoose from "mongoose";

import AppError from "../../../utils/AppError.js";

function normalizeDomain(domain) {
  if (typeof domain !== "string") {
    return "";
  }

  return domain
    .trim()
    .toLowerCase()
    .replace(/\.$/, "");
}

function normalizeNullableString(value) {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();

  return normalized.length > 0
    ? normalized
    : null;
}

function normalizeBoolean(value, fallback = false) {
  if (typeof value === "boolean") {
    return value;
  }

  return fallback;
}

function normalizePort(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const port = Number(value);

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new AppError(
      "proxyPort must be between 1 and 65535.",
      400
    );
  }

  return port;
}

function assertObjectId(value, fieldName) {
  if (
    !value ||
    !mongoose.Types.ObjectId.isValid(value)
  ) {
    throw new AppError(
      `${fieldName} is invalid.`,
      400
    );
  }

  return value;
}

function isOwner(server, user) {
  if (
    !server ||
    !server.createdBy ||
    !user?._id
  ) {
    return false;
  }

  return (
    server.createdBy.toString() ===
    user._id.toString()
  );
}

function buildCreateData(
  serverId,
  payload
) {
  return {
    server: serverId,

    project:
      payload.projectId || null,

    domain:
      normalizeDomain(
        payload.domain
      ),

    type:
      payload.type || "addon",

    mode:
      payload.mode || "proxy",

    documentRoot:
      normalizeNullableString(
        payload.documentRoot
      ),

    proxyHost:
      normalizeNullableString(
        payload.proxyHost
      ) || "127.0.0.1",

    proxyPort:
      normalizePort(
        payload.proxyPort
      ),

    redirectTo:
      normalizeNullableString(
        payload.redirectTo
      ),

    isPrimary:
      normalizeBoolean(
        payload.isPrimary,
        false
      ),

    status:
      "pending",

    lastError:
      null,
  };
}

function buildUpdateData(
  payload = {}
) {
  const updates = {};

  if (
    payload.domain !==
    undefined
  ) {
    updates.domain =
      normalizeDomain(
        payload.domain
      );
  }

  if (
    payload.mode !==
    undefined
  ) {
    updates.mode =
      payload.mode;
  }

  if (
    payload.documentRoot !==
    undefined
  ) {
    updates.documentRoot =
      payload.documentRoot;
  }

  if (
    payload.proxyHost !==
    undefined
  ) {
    updates.proxyHost =
      payload.proxyHost;
  }

  if (
    payload.proxyPort !==
    undefined
  ) {
    updates.proxyPort =
      payload.proxyPort;
  }

  if (
    payload.redirectTo !==
    undefined
  ) {
    updates.redirectTo =
      payload.redirectTo;
  }

  if (
    payload.isPrimary !==
    undefined
  ) {
    updates.isPrimary =
      payload.isPrimary;
  }

  return updates;
}

function toNginxSite(domain) {
  const source =
    typeof domain?.toObject === "function"
      ? domain.toObject()
      : domain;

  if (!source) {
    throw new AppError(
      "Domain runtime data is missing.",
      500
    );
  }

  const mode =
    source.mode ||
    "proxy";

  return {
    domain:
      source.domain,

    mode,

    documentRoot:
      source.documentRoot ??
      null,

    proxyHost:
      source.proxyHost ||
      "127.0.0.1",

    proxyPort:
      source.proxyPort ??
      null,

    redirectTo:
      source.redirectTo ??
      null,
  };
}

export default {
  normalizeDomain,
  normalizeNullableString,
  normalizeBoolean,
  normalizePort,
  assertObjectId,
  isOwner,
  buildCreateData,
  buildUpdateData,
  toNginxSite,
};