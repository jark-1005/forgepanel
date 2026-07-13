import mongoose from "mongoose";

/*
|--------------------------------------------------------------------------
| DNS VALIDATION ERROR
|--------------------------------------------------------------------------
*/

export class DnsValidationError extends Error {
  constructor(
    message,
    code = "DNS_VALIDATION_ERROR"
  ) {
    super(message);

    this.name = "DnsValidationError";
    this.code = code;
    this.statusCode = 400;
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
    !mongoose.Types.ObjectId.isValid(value)
  ) {
    throw new DnsValidationError(
      `${fieldName} must be a valid MongoDB ObjectId.`,
      "INVALID_OBJECT_ID"
    );
  }

  return value;
}

/*
|--------------------------------------------------------------------------
| VALIDATE DOMAIN ID
|--------------------------------------------------------------------------
*/

export function validateDomainId(domainId) {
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

export function validateServerId(serverId) {
  return validateObjectId(
    serverId,
    "serverId"
  );
}

/*
|--------------------------------------------------------------------------
| VALIDATE CHECK-ALL OPTIONS
|--------------------------------------------------------------------------
|
| Accepted body:
|
| {}
|
| or:
|
| {
|   "concurrency": 5
| }
|
*/

export function validateCheckAllOptions(
  body = {}
) {
  if (
    body === null ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    throw new DnsValidationError(
      "Request body must be a JSON object.",
      "INVALID_REQUEST_BODY"
    );
  }

  const allowedFields = new Set([
    "concurrency",
  ]);

  const unknownFields = Object.keys(
    body
  ).filter(
    (field) => !allowedFields.has(field)
  );

  if (unknownFields.length > 0) {
    throw new DnsValidationError(
      `Unknown request field(s): ${unknownFields.join(
        ", "
      )}.`,
      "UNKNOWN_REQUEST_FIELDS"
    );
  }

  if (
    body.concurrency === undefined
  ) {
    return {};
  }

  const concurrency = Number(
    body.concurrency
  );

  if (
    !Number.isInteger(concurrency)
  ) {
    throw new DnsValidationError(
      "concurrency must be an integer.",
      "INVALID_CONCURRENCY"
    );
  }

  if (
    concurrency < 1 ||
    concurrency > 20
  ) {
    throw new DnsValidationError(
      "concurrency must be between 1 and 20.",
      "INVALID_CONCURRENCY"
    );
  }

  return {
    concurrency,
  };
}