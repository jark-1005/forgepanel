import mongoose from "mongoose";

/*
|--------------------------------------------------------------------------
| SSL VALIDATION ERROR
|--------------------------------------------------------------------------
*/

export class SslValidationError extends Error {
  constructor(
    message,
    code = "SSL_VALIDATION_ERROR",
    statusCode = 400
  ) {
    super(message);

    this.name =
      "SslValidationError";

    this.code =
      code;

    this.statusCode =
      statusCode;
  }
}

/*
|--------------------------------------------------------------------------
| VALIDATE OBJECT ID
|--------------------------------------------------------------------------
*/

function validateObjectId(
  value,
  fieldName
) {
  if (
    typeof value !== "string" ||
    !mongoose.Types.ObjectId.isValid(
      value
    )
  ) {
    throw new SslValidationError(
      `${fieldName} must be a valid MongoDB ObjectId.`,
      "INVALID_OBJECT_ID",
      400
    );
  }

  return value;
}

/*
|--------------------------------------------------------------------------
| VALIDATE DOMAIN ID
|--------------------------------------------------------------------------
*/

export function validateDomainId(
  domainId
) {
  return validateObjectId(
    domainId,
    "domainId"
  );
}

/*
|--------------------------------------------------------------------------
| VALIDATE SERVER ID
|--------------------------------------------------------------------------
*/

export function validateServerId(
  serverId
) {
  return validateObjectId(
    serverId,
    "serverId"
  );
}

/*
|--------------------------------------------------------------------------
| REQUIRE JSON OBJECT
|--------------------------------------------------------------------------
*/

function requireObject(
  body
) {
  if (
    body === null ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    throw new SslValidationError(
      "Request body must be a JSON object.",
      "INVALID_REQUEST_BODY",
      400
    );
  }

  return body;
}

/*
|--------------------------------------------------------------------------
| VALIDATE ALLOWED FIELDS
|--------------------------------------------------------------------------
*/

function validateAllowedFields(
  body,
  allowedFields
) {
  const allowed =
    new Set(
      allowedFields
    );

  const unknownFields =
    Object.keys(
      body
    ).filter(
      (field) =>
        !allowed.has(
          field
        )
    );

  if (
    unknownFields.length >
    0
  ) {
    throw new SslValidationError(
      `Unknown request field(s): ${unknownFields.join(
        ", "
      )}.`,
      "UNKNOWN_REQUEST_FIELDS",
      400
    );
  }
}

/*
|--------------------------------------------------------------------------
| VALIDATE ISSUE OPTIONS
|--------------------------------------------------------------------------
*/

export function validateIssueOptions(
  body = {}
) {
  requireObject(
    body
  );

  validateAllowedFields(
    body,
    [
      "email",
    ]
  );

  if (
    typeof body.email !==
      "string" ||
    body.email.trim().length ===
      0
  ) {
    throw new SslValidationError(
      "email is required.",
      "EMAIL_REQUIRED",
      400
    );
  }

  return {
    email:
      body.email.trim(),
  };
}

/*
|--------------------------------------------------------------------------
| VALIDATE RENEW OPTIONS
|--------------------------------------------------------------------------
*/

export function validateRenewOptions(
  body = {}
) {
  requireObject(
    body
  );

  validateAllowedFields(
    body,
    [
      "force",
    ]
  );

  if (
    body.force !== undefined &&
    typeof body.force !==
      "boolean"
  ) {
    throw new SslValidationError(
      "force must be a boolean.",
      "INVALID_FORCE",
      400
    );
  }

  return {
    force:
      body.force === true,
  };
}

/*
|--------------------------------------------------------------------------
| VALIDATE RENEW ALL OPTIONS
|--------------------------------------------------------------------------
*/

export function validateRenewAllOptions(
  body = {}
) {
  requireObject(
    body
  );

  validateAllowedFields(
    body,
    [
      "concurrency",
      "force",
    ]
  );

  const result = {
    force:
      body.force === true,
  };

  if (
    body.force !== undefined &&
    typeof body.force !==
      "boolean"
  ) {
    throw new SslValidationError(
      "force must be a boolean.",
      "INVALID_FORCE",
      400
    );
  }

  if (
    body.concurrency !==
    undefined
  ) {
    if (
      typeof body.concurrency !==
        "number" ||
      !Number.isInteger(
        body.concurrency
      )
    ) {
      throw new SslValidationError(
        "concurrency must be an integer.",
        "INVALID_CONCURRENCY",
        400
      );
    }

    if (
      body.concurrency < 1 ||
      body.concurrency > 10
    ) {
      throw new SslValidationError(
        "concurrency must be between 1 and 10.",
        "INVALID_CONCURRENCY",
        400
      );
    }

    result.concurrency =
      body.concurrency;
  }

  return result;
}

export default {
  validateDomainId,
  validateServerId,
  validateIssueOptions,
  validateRenewOptions,
  validateRenewAllOptions,
};