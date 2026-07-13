import {
  checkDomainDns,
  getDomainDnsState,
  getServerDnsState,
  checkAllServerDns,
  DnsServiceError,
} from "../services/dns.service.js";

import {
  validateDomainId,
  validateServerId,
  validateCheckAllOptions,
  DnsValidationError,
} from "../validators/dns.validator.js";

/*
|--------------------------------------------------------------------------
| DNS ERROR RESPONSE
|--------------------------------------------------------------------------
*/

function handleDnsError(res, error) {
  if (
    error instanceof DnsValidationError ||
    error instanceof DnsServiceError
  ) {
    return res.status(
      error.statusCode || 400
    ).json({
      success: false,
      error: {
        code:
          error.code ||
          "DNS_ERROR",
        message: error.message,
      },
    });
  }

  console.error(
    "[DNS CONTROLLER ERROR]",
    error
  );

  return res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message:
        "An unexpected DNS error occurred.",
    },
  });
}

/*
|--------------------------------------------------------------------------
| GET DOMAIN DNS STATE
|--------------------------------------------------------------------------
|
| GET /api/dns/domain/:domainId
|
*/

export async function getDomainDns(
  req,
  res
) {
  try {
    const domainId = validateDomainId(
      req.params.domainId
    );

    const dnsState =
      await getDomainDnsState(
        domainId,
        req.user._id
      );

    return res.status(200).json({
      success: true,
      data: dnsState,
    });
  } catch (error) {
    return handleDnsError(
      res,
      error
    );
  }
}

/*
|--------------------------------------------------------------------------
| CHECK DOMAIN DNS
|--------------------------------------------------------------------------
|
| POST /api/dns/domain/:domainId/check
|
*/

export async function checkDomainDnsNow(
  req,
  res
) {
  try {
    const domainId = validateDomainId(
      req.params.domainId
    );

    const dnsState =
      await checkDomainDns(
        domainId,
        req.user._id
      );

    return res.status(200).json({
      success: true,
      data: dnsState,
    });
  } catch (error) {
    return handleDnsError(
      res,
      error
    );
  }
}

/*
|--------------------------------------------------------------------------
| GET SERVER DNS STATE
|--------------------------------------------------------------------------
|
| GET /api/dns/server/:serverId
|
*/

export async function getServerDns(
  req,
  res
) {
  try {
    const serverId = validateServerId(
      req.params.serverId
    );

    const dnsState =
      await getServerDnsState(
        serverId,
        req.user._id
      );

    return res.status(200).json({
      success: true,
      data: dnsState,
    });
  } catch (error) {
    return handleDnsError(
      res,
      error
    );
  }
}

/*
|--------------------------------------------------------------------------
| CHECK ALL SERVER DOMAINS
|--------------------------------------------------------------------------
|
| POST /api/dns/server/:serverId/check-all
|
| Body:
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

export async function checkAllServerDnsNow(
  req,
  res
) {
  try {
    const serverId = validateServerId(
      req.params.serverId
    );

    const options =
      validateCheckAllOptions(
        req.body ?? {}
      );

    const result =
      await checkAllServerDns(
        serverId,
        req.user._id,
        options
      );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleDnsError(
      res,
      error
    );
  }
}