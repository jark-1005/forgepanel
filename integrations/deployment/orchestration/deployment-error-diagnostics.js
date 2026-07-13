/* -------------------------------------------------------
 * DEPLOYMENT ERROR DIAGNOSTICS
 * ----------------------------------------------------- */

const DEPLOYMENT_ERROR_DIAGNOSTIC_FIELDS =
  Object.freeze([
    "code",
    "statusCode",
    "exitCode",
    "timedOut",
    "stdout",
    "stderr",
    "strategy",
    "strategies",
    "blockers",
    "preflight",
    "expectedRemoteCommit",
    "currentCommit",
    "remoteCommit",
    "tracking",
    "workingTree",
  ]);

/* -------------------------------------------------------
 * FORBIDDEN DIAGNOSTIC KEYS
 * ----------------------------------------------------- */

const DEPLOYMENT_ERROR_FORBIDDEN_KEYS =
  Object.freeze([
    "server",
    "context",
    "deploymentcontext",
    "project",
    "password",
    "encryptedpassword",
    "encryptedpassphrase",
    "privatekey",
    "passphrase",
    "sshkey",
    "authtype",
    "token",
    "accesstoken",
    "refreshtoken",
    "authorization",
    "cookie",
    "secret",
    "clientsecret",
  ]);

const DEPLOYMENT_ERROR_FORBIDDEN_KEY_SET =
  new Set(
    DEPLOYMENT_ERROR_FORBIDDEN_KEYS
  );

/* -------------------------------------------------------
 * NORMALIZE DIAGNOSTIC KEY
 * ----------------------------------------------------- */

const normalizeDiagnosticKey = (
  key
) =>
  String(
    key ?? ""
  )
    .trim()
    .toLowerCase();

/* -------------------------------------------------------
 * FORBIDDEN DIAGNOSTIC KEY
 * ----------------------------------------------------- */

const isForbiddenDiagnosticKey = (
  key
) =>
  DEPLOYMENT_ERROR_FORBIDDEN_KEY_SET
    .has(
      normalizeDiagnosticKey(
        key
      )
    );

/* -------------------------------------------------------
 * SAFE PLAIN OBJECT
 * ----------------------------------------------------- */

const isPlainObject = (
  value
) => {
  if (
    !value ||
    typeof value !==
      "object" ||
    Array.isArray(value)
  ) {
    return false;
  }

  const prototype =
    Object.getPrototypeOf(
      value
    );

  return (
    prototype ===
      Object.prototype ||
    prototype ===
      null
  );
};

/* -------------------------------------------------------
 * CLONE DIAGNOSTIC VALUE
 * ----------------------------------------------------- */

const cloneDiagnosticValue = (
  value
) => {
  if (
    value === null ||
    typeof value ===
      "string" ||
    typeof value ===
      "number" ||
    typeof value ===
      "boolean"
  ) {
    return value;
  }

  if (
    Array.isArray(
      value
    )
  ) {
    const clonedItems =
      [];

    for (
      const item of
      value
    ) {
      const projectedItem =
        cloneDiagnosticValue(
          item
        );

      if (
        projectedItem !==
        undefined
      ) {
        clonedItems.push(
          projectedItem
        );
      }
    }

    return clonedItems;
  }

  if (
    !isPlainObject(
      value
    )
  ) {
    return undefined;
  }

  const cloned = {};

  for (
    const [
      key,
      nestedValue,
    ] of Object.entries(
      value
    )
  ) {
    if (
      isForbiddenDiagnosticKey(
        key
      )
    ) {
      continue;
    }

    const projectedValue =
      cloneDiagnosticValue(
        nestedValue
      );

    if (
      projectedValue !==
      undefined
    ) {
      cloned[key] =
        projectedValue;
    }
  }

  return cloned;
};

/* -------------------------------------------------------
 * PROJECT DEPLOYMENT ERROR DIAGNOSTICS
 * ----------------------------------------------------- */

const projectDeploymentErrorDiagnostics =
  (
    error
  ) => {
    if (!error) {
      return {};
    }

    const diagnosticErrors =
      isPlainObject(
        error.errors
      )
        ? error.errors
        : {};

    const diagnostics = {};

    for (
      const field of
      DEPLOYMENT_ERROR_DIAGNOSTIC_FIELDS
    ) {
      if (
        isForbiddenDiagnosticKey(
          field
        )
      ) {
        continue;
      }

      const value =
        error[field] ??
        diagnosticErrors[field];

      if (
        value ===
        undefined
      ) {
        continue;
      }

      const projectedValue =
        cloneDiagnosticValue(
          value
        );

      if (
        projectedValue !==
        undefined
      ) {
        diagnostics[field] =
          projectedValue;
      }
    }

    return diagnostics;
  };

export {
  DEPLOYMENT_ERROR_DIAGNOSTIC_FIELDS,
  DEPLOYMENT_ERROR_FORBIDDEN_KEYS,
  isPlainObject,
  normalizeDiagnosticKey,
  isForbiddenDiagnosticKey,
  cloneDiagnosticValue,
  projectDeploymentErrorDiagnostics,
};

export default projectDeploymentErrorDiagnostics;