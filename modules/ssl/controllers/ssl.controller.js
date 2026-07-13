import {
  getDomainSslState,
  getOwnedDomainSslOperationHistory,
  issueDomainSsl,
  renewDomainSsl,
  revokeDomainSsl,
  getServerSslState,
  renewAllServerSsl,
  SslServiceError,
} from "../services/ssl.service.js";

import {
  validateDomainId,
  validateServerId,
  validateIssueOptions,
  validateRenewOptions,
  validateRenewAllOptions,
  SslValidationError,
} from "../validators/ssl.validator.js";

import {
  SslHelperError,
} from "../helpers/ssl.helpers.js";

import {
  SSLManagerError,
} from "../../../integrations/ssl/ssl.manager.js";

/*
|--------------------------------------------------------------------------
| HANDLE SSL ERROR
|--------------------------------------------------------------------------
*/

function handleSslError(
  res,
  error
) {
  if (
    error instanceof
      SslValidationError
  ) {
    return res.status(
      error.statusCode ||
        400
    ).json({
      success:
        false,

      error: {
        code:
          error.code ||
          "SSL_VALIDATION_ERROR",

        message:
          error.message,
      },
    });
  }

  if (
    error instanceof
      SslServiceError
  ) {
    return res.status(
      error.statusCode ||
        500
    ).json({
      success:
        false,

      error: {
        code:
          error.code ||
          "SSL_SERVICE_ERROR",

        message:
          error.message,
      },
    });
  }

  if (
    error instanceof
      SslHelperError
  ) {
    return res.status(
      422
    ).json({
      success:
        false,

      error: {
        code:
          error.code ||
          "SSL_HELPER_ERROR",

        message:
          error.message,
      },
    });
  }

  if (
    error instanceof
      SSLManagerError
  ) {
    return res.status(
      502
    ).json({
      success:
        false,

      error: {
        code:
          error.code ||
          "SSL_REMOTE_OPERATION_FAILED",

        message:
          error.message,

        details:
          error.details ??
          null,
      },
    });
  }

  console.error(
    "[SSL CONTROLLER ERROR]",
    error
  );

  return res.status(
    500
  ).json({
    success:
      false,

    error: {
      code:
        "INTERNAL_SERVER_ERROR",

      message:
        "An unexpected SSL error occurred.",
    },
  });
}




/*
|--------------------------------------------------------------------------
| GET DOMAIN SSL OPERATION HISTORY
|--------------------------------------------------------------------------
|
| GET /api/ssl/domain/:domainId/history
|
*/

export async function getDomainSslHistory(
  req,
  res
) {
  try {
    const domainId =
      validateDomainId(
        req.params.domainId
      );

    const history =
      await getOwnedDomainSslOperationHistory(
        domainId,
        req.user._id,
        {
          limit:
            req.query.limit,
        }
      );

    return res.status(
      200
    ).json({
      success:
        true,

      data:
        history,
    });
  } catch (error) {
    return handleSslError(
      res,
      error
    );
  }
}
/*
|--------------------------------------------------------------------------
| GET DOMAIN SSL
|--------------------------------------------------------------------------
|
| GET /api/ssl/domain/:domainId
|
*/

export async function getDomainSsl(
  req,
  res
) {
  try {
    const domainId =
      validateDomainId(
        req.params.domainId
      );

    const state =
      await getDomainSslState(
        domainId,
        req.user._id
      );

    return res.status(
      200
    ).json({
      success:
        true,

      data:
        state,
    });
  } catch (error) {
    return handleSslError(
      res,
      error
    );
  }
}

/*
|--------------------------------------------------------------------------
| ISSUE DOMAIN SSL
|--------------------------------------------------------------------------
|
| POST /api/ssl/domain/:domainId/issue
|
*/

export async function issueDomainSslNow(
  req,
  res
) {
  try {
    const domainId =
      validateDomainId(
        req.params.domainId
      );

    const options =
      validateIssueOptions(
        req.body ?? {}
      );

    const state =
      await issueDomainSsl(
        domainId,
        req.user._id,
        options
      );

    return res.status(
      200
    ).json({
      success:
        true,

      data:
        state,
    });
  } catch (error) {
    return handleSslError(
      res,
      error
    );
  }
}

/*
|--------------------------------------------------------------------------
| RENEW DOMAIN SSL
|--------------------------------------------------------------------------
|
| POST /api/ssl/domain/:domainId/renew
|
*/

export async function renewDomainSslNow(
  req,
  res
) {
  try {
    const domainId =
      validateDomainId(
        req.params.domainId
      );

    const options =
      validateRenewOptions(
        req.body ?? {}
      );

    const state =
      await renewDomainSsl(
        domainId,
        req.user._id,
        options
      );

    return res.status(
      200
    ).json({
      success:
        true,

      data:
        state,
    });
  } catch (error) {
    return handleSslError(
      res,
      error
    );
  }
}

/*
|--------------------------------------------------------------------------
| REVOKE DOMAIN SSL
|--------------------------------------------------------------------------
|
| POST /api/ssl/domain/:domainId/revoke
|
*/

export async function revokeDomainSslNow(
  req,
  res
) {
  try {
    const domainId =
      validateDomainId(
        req.params.domainId
      );

    const state =
      await revokeDomainSsl(
        domainId,
        req.user._id
      );

    return res.status(
      200
    ).json({
      success:
        true,

      data:
        state,
    });
  } catch (error) {
    return handleSslError(
      res,
      error
    );
  }
}

/*
|--------------------------------------------------------------------------
| GET SERVER SSL
|--------------------------------------------------------------------------
|
| GET /api/ssl/server/:serverId
|
*/

export async function getServerSsl(
  req,
  res
) {
  try {
    const serverId =
      validateServerId(
        req.params.serverId
      );

    const state =
      await getServerSslState(
        serverId,
        req.user._id
      );

    return res.status(
      200
    ).json({
      success:
        true,

      data:
        state,
    });
  } catch (error) {
    return handleSslError(
      res,
      error
    );
  }
}

/*
|--------------------------------------------------------------------------
| RENEW ALL SERVER SSL
|--------------------------------------------------------------------------
|
| POST /api/ssl/server/:serverId/renew-all
|
*/

export async function renewAllServerSslNow(
  req,
  res
) {
  try {
    const serverId =
      validateServerId(
        req.params.serverId
      );

    const options =
      validateRenewAllOptions(
        req.body ?? {}
      );

    const result =
      await renewAllServerSsl(
        serverId,
        req.user._id,
        options
      );

    return res.status(
      200
    ).json({
      success:
        true,

      data:
        result,
    });
  } catch (error) {
    return handleSslError(
      res,
      error
    );
  }
}