import SslOperation from "../../../models/ssl-operation.model.js";

/*
|--------------------------------------------------------------------------
| NORMALIZE TRIGGER
|--------------------------------------------------------------------------
*/

function normalizeTrigger(
  trigger
) {
  const allowedTriggers = [
    "manual",
    "auto",
    "renew_all",
  ];

  if (
    allowedTriggers.includes(
      trigger
    )
  ) {
    return trigger;
  }

  return "manual";
}

/*
|--------------------------------------------------------------------------
| START SSL OPERATION
|--------------------------------------------------------------------------
*/

export async function startSslOperation({
  serverId,
  domainId,
  userId = null,
  domainName,
  operation,
  trigger = "manual",
  previousSerialNumber = null,
  previousExpiresAt = null,
}) {
  const sslOperation =
    await SslOperation.create({
      server:
        serverId,

      domain:
        domainId,

      user:
        userId,

      domainName,

      operation,

      trigger:
        normalizeTrigger(
          trigger
        ),

      status:
        "running",

      previousSerialNumber,

      previousExpiresAt,

      startedAt:
        new Date(),
    });

  return sslOperation;
}

/*
|--------------------------------------------------------------------------
| COMPLETE SSL OPERATION
|--------------------------------------------------------------------------
*/

export async function completeSslOperation(
  operationId,
  {
    status,
    resultingSerialNumber = null,
    resultingExpiresAt = null,
    errorCode = null,
    errorMessage = null,
  }
) {
  const completedAt =
    new Date();

  const sslOperation =
    await SslOperation.findById(
      operationId
    );

  if (!sslOperation) {
    throw new Error(
      "SSL operation audit record was not found."
    );
  }

  const startedAt =
    new Date(
      sslOperation.startedAt
    );

  const durationMs =
    Math.max(
      0,
      completedAt.getTime() -
        startedAt.getTime()
    );

  sslOperation.status =
    status;

  sslOperation.resultingSerialNumber =
    resultingSerialNumber;

  sslOperation.resultingExpiresAt =
    resultingExpiresAt;

  sslOperation.completedAt =
    completedAt;

  sslOperation.durationMs =
    durationMs;

  sslOperation.errorCode =
    errorCode;

  sslOperation.errorMessage =
    errorMessage;

  await sslOperation.save();

  return sslOperation;
}

/*
|--------------------------------------------------------------------------
| MARK SSL OPERATION SUCCEEDED
|--------------------------------------------------------------------------
*/

export async function succeedSslOperation(
  operationId,
  result
) {
  return completeSslOperation(
    operationId,
    {
      status:
        "succeeded",

      resultingSerialNumber:
        result?.sslSerialNumber ??
        result?.serialNumber ??
        null,

      resultingExpiresAt:
        result?.sslExpiresAt ??
        result?.expiresAt ??
        null,

      errorCode:
        null,

      errorMessage:
        null,
    }
  );
}

/*
|--------------------------------------------------------------------------
| MARK SSL OPERATION BLOCKED
|--------------------------------------------------------------------------
*/

export async function blockSslOperation(
  operationId,
  result
) {
  return completeSslOperation(
    operationId,
    {
      status:
        "blocked",

      resultingSerialNumber:
        result?.sslSerialNumber ??
        result?.serialNumber ??
        null,

      resultingExpiresAt:
        result?.sslExpiresAt ??
        result?.expiresAt ??
        null,

      errorCode:
        result?.code ??
        "SSL_OPERATION_BLOCKED",

      errorMessage:
        result?.sslLastError ??
        result?.error ??
        "SSL operation was blocked.",
    }
  );
}

/*
|--------------------------------------------------------------------------
| MARK SSL OPERATION FAILED
|--------------------------------------------------------------------------
*/

export async function failSslOperation(
  operationId,
  error
) {
  return completeSslOperation(
    operationId,
    {
      status:
        "failed",

      resultingSerialNumber:
        null,

      resultingExpiresAt:
        null,

      errorCode:
        error?.code ??
        "SSL_OPERATION_FAILED",

      errorMessage:
        error?.message ??
        "SSL operation failed.",
    }
  );
}

/*
|--------------------------------------------------------------------------
| GET DOMAIN SSL OPERATION HISTORY
|--------------------------------------------------------------------------
*/

export async function getDomainSslOperationHistory(
  domainId,
  {
    limit = 50,
  } = {}
) {
  const parsedLimit =
    Number.parseInt(
      limit,
      10
    );

  const normalizedLimit =
    Number.isInteger(
      parsedLimit
    )
      ? Math.min(
          Math.max(
            parsedLimit,
            1
          ),
          100
        )
      : 50;

  return SslOperation.find({
    domain:
      domainId,
  })
    .sort({
      startedAt:
        -1,
    })
    .limit(
      normalizedLimit
    )
    .lean();
}


/*
|--------------------------------------------------------------------------
| SAFE START SSL OPERATION
|--------------------------------------------------------------------------
|
| Audit persistence MUST NEVER break the SSL lifecycle.
|
*/

export async function safeStartSslOperation(
  payload
) {
  try {
    return await startSslOperation(
      payload
    );
  } catch (error) {
    console.error(
      `[SSL AUDIT] Failed to start operation audit: ${error.message}`
    );

    return null;
  }
}

/*
|--------------------------------------------------------------------------
| SAFE SUCCEED SSL OPERATION
|--------------------------------------------------------------------------
*/

export async function safeSucceedSslOperation(
  operationId,
  result
) {
  if (!operationId) {
    return null;
  }

  try {
    return await succeedSslOperation(
      operationId,
      result
    );
  } catch (error) {
    console.error(
      `[SSL AUDIT] Failed to complete success audit: ${error.message}`
    );

    return null;
  }
}

/*
|--------------------------------------------------------------------------
| SAFE BLOCK SSL OPERATION
|--------------------------------------------------------------------------
*/

export async function safeBlockSslOperation(
  operationId,
  result
) {
  if (!operationId) {
    return null;
  }

  try {
    return await blockSslOperation(
      operationId,
      result
    );
  } catch (error) {
    console.error(
      `[SSL AUDIT] Failed to complete blocked audit: ${error.message}`
    );

    return null;
  }
}

/*
|--------------------------------------------------------------------------
| SAFE FAIL SSL OPERATION
|--------------------------------------------------------------------------
*/

export async function safeFailSslOperation(
  operationId,
  error
) {
  if (!operationId) {
    return null;
  }

  try {
    return await failSslOperation(
      operationId,
      error
    );
  } catch (auditError) {
    console.error(
      `[SSL AUDIT] Failed to complete failure audit: ${auditError.message}`
    );

    return null;
  }
}