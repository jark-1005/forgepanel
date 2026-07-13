import Domain from "../../../models/Domain.js";
import Server from "../../../models/Server.js";

import dnsEvents, {
  DNS_EVENTS,
} from "../events/dns.events.js";

import {
  resolvePublicDns,
  buildDnsCheckResult,
  normalizeIpAddress,
} from "../helpers/dns.helpers.js";
/*
|--------------------------------------------------------------------------
| DNS CHECK LOCKS
|--------------------------------------------------------------------------
|
| One DNS check per domain ID may execute at a time.
|
*/

const domainCheckLocks = new Map();

/*
|--------------------------------------------------------------------------
| DEFAULT CHECK-ALL CONCURRENCY
|--------------------------------------------------------------------------
*/

const DEFAULT_CHECK_ALL_CONCURRENCY = 5;
const MAX_CHECK_ALL_CONCURRENCY = 20;

/*
|--------------------------------------------------------------------------
| DNS SERVICE ERROR
|--------------------------------------------------------------------------
*/

export class DnsServiceError extends Error {
  constructor(
    message,
    code,
    statusCode = 500
  ) {
    super(message);

    this.name = "DnsServiceError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

/*
|--------------------------------------------------------------------------
| NORMALIZE CONCURRENCY
|--------------------------------------------------------------------------
*/

function normalizeConcurrency(value) {
  const parsed = Number.parseInt(
    value,
    10
  );

  if (
    !Number.isInteger(parsed) ||
    parsed < 1
  ) {
    return DEFAULT_CHECK_ALL_CONCURRENCY;
  }

  return Math.min(
    parsed,
    MAX_CHECK_ALL_CONCURRENCY
  );
}

/*
|--------------------------------------------------------------------------
| GET OWNED SERVER
|--------------------------------------------------------------------------
*/

async function getOwnedServer(
  serverId,
  userId
) {
  const server = await Server.findOne({
    _id: serverId,
    createdBy: userId,
    isDeleted: false,
  }).lean();

  if (!server) {
    throw new DnsServiceError(
      "Server not found.",
      "SERVER_NOT_FOUND",
      404
    );
  }

  return server;
}

/*
|--------------------------------------------------------------------------
| GET OWNED DOMAIN
|--------------------------------------------------------------------------
*/

async function getOwnedDomain(
  domainId,
  userId
) {
  const domain = await Domain.findById(
    domainId
  ).lean();

  if (!domain) {
    throw new DnsServiceError(
      "Domain not found.",
      "DOMAIN_NOT_FOUND",
      404
    );
  }

  const server = await getOwnedServer(
    domain.server,
    userId
  );

  return {
    domain,
    server,
  };
}

/*
|--------------------------------------------------------------------------
| FORMAT DNS STATE
|--------------------------------------------------------------------------
*/

function formatDnsState(
  domain,
  server = null
) {
  return {
    id: domain._id,

    domainId: domain._id,

    serverId: domain.server,

    projectId:
      domain.project ?? null,

    domain: domain.domain,

    domainStatus: domain.status,

    dnsStatus:
      domain.dnsStatus ??
      "unchecked",

    dnsVerified:
      domain.dnsVerified ??
      false,

    expectedTarget:
      domain.dnsExpectedTarget ??
      normalizeIpAddress(
        server?.ipAddress
      ) ??
      null,

    resolvedAddresses:
      domain.dnsResolvedAddresses ??
      [],

    checkedAt:
      domain.dnsCheckedAt ??
      null,

    verifiedAt:
      domain.dnsVerifiedAt ??
      null,

    error:
      domain.dnsLastError ??
      null,
  };
}

/*
|--------------------------------------------------------------------------
| PERSIST DNS RESULT
|--------------------------------------------------------------------------
|
| DNS-only fields.
|
| NEVER write:
|
| - status
| - lastError
| - nginxConfigPath
| - sslEnabled
|
*/

async function persistDnsResult(
  domainId,
  result,
  checkedAt
) {
  const update = {
    dnsStatus:
      result.status,

    dnsVerified:
      result.verified,

    dnsExpectedTarget:
      result.expectedTarget,

    dnsResolvedAddresses:
      result.resolvedAddresses,

    dnsCheckedAt:
      checkedAt,

    dnsLastError:
      result.error ?? null,
  };

  if (result.verified) {
    update.dnsVerifiedAt =
      checkedAt;
  }

  const domain =
    await Domain.findByIdAndUpdate(
      domainId,
      {
        $set: update,
      },
      {
        new: true,
        runValidators: true,
      }
    ).lean();

  if (!domain) {
    throw new DnsServiceError(
      "Domain disappeared while saving DNS state.",
      "DOMAIN_NOT_FOUND",
      404
    );
  }

  return domain;
}

/*
|--------------------------------------------------------------------------
| PERSIST DNS FAILURE
|--------------------------------------------------------------------------
*/

async function persistDnsFailure(
  domainId,
  expectedTarget,
  error,
  checkedAt
) {
  const message =
    error?.message ||
    "Public DNS lookup failed.";

  const domain =
    await Domain.findByIdAndUpdate(
      domainId,
      {
        $set: {
          dnsStatus:
            "check_failed",

          dnsVerified:
            false,

          dnsExpectedTarget:
            expectedTarget,

          dnsResolvedAddresses:
            error?.dnsResult
              ?.addresses ?? [],

          dnsCheckedAt:
            checkedAt,

          dnsLastError:
            message,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).lean();

  if (!domain) {
    throw new DnsServiceError(
      "Domain disappeared while saving DNS failure.",
      "DOMAIN_NOT_FOUND",
      404
    );
  }

  return domain;
}

/*
|--------------------------------------------------------------------------
| EXECUTE DOMAIN DNS CHECK
|--------------------------------------------------------------------------
*/

async function executeDomainDnsCheck(
  domainId,
  userId
) {
  const {
    domain,
    server,
  } = await getOwnedDomain(
    domainId,
    userId
  );

  const expectedTarget =
    normalizeIpAddress(
      server.ipAddress
    );

  if (!expectedTarget) {
    throw new DnsServiceError(
      "Server does not have a valid DNS target IP address.",
      "INVALID_SERVER_IP",
      422
    );
  }

  /*
  |--------------------------------------------------------------------------
  | MARK CHECKING
  |--------------------------------------------------------------------------
  */

  await Domain.updateOne(
    {
      _id: domain._id,
    },
    {
      $set: {
        dnsStatus:
          "checking",

        dnsExpectedTarget:
          expectedTarget,

        dnsLastError:
          null,
      },
    }
  );

  /*
  |--------------------------------------------------------------------------
  | EMIT CHECK STARTED
  |--------------------------------------------------------------------------
  */

  dnsEvents.emit(
    DNS_EVENTS.DOMAIN_CHECK_STARTED,
    {
      domainId:
        domain._id,

      serverId:
        domain.server,

      domain:
        domain.domain,

      dnsStatus:
        "checking",
    }
  );

  const checkedAt =
    new Date();

  try {
    const resolution =
      await resolvePublicDns(
        domain.domain
      );

    const result =
      buildDnsCheckResult({
        resolvedAddresses:
          resolution.addresses,

        expectedTarget,
      });

    const updatedDomain =
      await persistDnsResult(
        domain._id,
        result,
        checkedAt
      );

    const dnsState =
      formatDnsState(
        updatedDomain,
        server
      );

    dnsEvents.emit(
      DNS_EVENTS.DOMAIN_UPDATED,
      dnsState
    );

    return dnsState;
  } catch (error) {
    const updatedDomain =
      await persistDnsFailure(
        domain._id,
        expectedTarget,
        error,
        checkedAt
      );

    const dnsState =
      formatDnsState(
        updatedDomain,
        server
      );

    dnsEvents.emit(
      DNS_EVENTS.DOMAIN_UPDATED,
      dnsState
    );

    return dnsState;
  }
}

/*
|--------------------------------------------------------------------------
| CHECK DOMAIN DNS
|--------------------------------------------------------------------------
*/

export async function checkDomainDns(
  domainId,
  userId
) {
  const lockKey =
    String(domainId);

  const existingLock =
    domainCheckLocks.get(
      lockKey
    );

  if (existingLock) {
    return existingLock;
  }

  const checkPromise =
    executeDomainDnsCheck(
      domainId,
      userId
    );

  domainCheckLocks.set(
    lockKey,
    checkPromise
  );

  try {
    return await checkPromise;
  } finally {
    if (
      domainCheckLocks.get(
        lockKey
      ) === checkPromise
    ) {
      domainCheckLocks.delete(
        lockKey
      );
    }
  }
}

/*
|--------------------------------------------------------------------------
| GET DOMAIN DNS STATE
|--------------------------------------------------------------------------
*/

export async function getDomainDnsState(
  domainId,
  userId
) {
  const {
    domain,
    server,
  } = await getOwnedDomain(
    domainId,
    userId
  );

  return formatDnsState(
    domain,
    server
  );
}

/*
|--------------------------------------------------------------------------
| GET SERVER DNS STATE
|--------------------------------------------------------------------------
*/

export async function getServerDnsState(
  serverId,
  userId
) {
  const server =
    await getOwnedServer(
      serverId,
      userId
    );

  const domains =
    await Domain.find({
      server: server._id,
    })
      .sort({
        isPrimary: -1,
        domain: 1,
      })
      .lean();

  const formattedDomains =
    domains.map(
      (domain) =>
        formatDnsState(
          domain,
          server
        )
    );

  const summary = {
    total:
      formattedDomains.length,

    unchecked: 0,

    checking: 0,

    correct: 0,

    incorrectTarget: 0,

    notResolved: 0,

    checkFailed: 0,
  };

  for (
    const domain of
    formattedDomains
  ) {
    switch (
      domain.dnsStatus
    ) {
      case "unchecked":
        summary.unchecked += 1;
        break;

      case "checking":
        summary.checking += 1;
        break;

      case "correct":
        summary.correct += 1;
        break;

      case "incorrect_target":
        summary.incorrectTarget += 1;
        break;

      case "not_resolved":
        summary.notResolved += 1;
        break;

      case "check_failed":
        summary.checkFailed += 1;
        break;

      default:
        summary.unchecked += 1;
        break;
    }
  }

  return {
    server: {
      id:
        server._id,

      name:
        server.name,

      hostname:
        server.hostname,

      ipAddress:
        server.ipAddress,
    },

    summary,

    domains:
      formattedDomains,
  };
}

/*
|--------------------------------------------------------------------------
| RUN BOUNDED CONCURRENCY
|--------------------------------------------------------------------------
*/

async function runBounded(
  items,
  concurrency,
  worker
) {
  const results =
    new Array(
      items.length
    );

  let nextIndex = 0;

  async function runner() {
    while (true) {
      const currentIndex =
        nextIndex;

      nextIndex += 1;

      if (
        currentIndex >=
        items.length
      ) {
        return;
      }

      try {
        results[currentIndex] = {
          success: true,

          value:
            await worker(
              items[
                currentIndex
              ],
              currentIndex
            ),
        };
      } catch (error) {
        results[currentIndex] = {
          success: false,

          error,
        };
      }
    }
  }

  const workerCount =
    Math.min(
      concurrency,
      items.length
    );

  await Promise.all(
    Array.from(
      {
        length:
          workerCount,
      },
      () => runner()
    )
  );

  return results;
}

/*
|--------------------------------------------------------------------------
| CHECK ALL SERVER DOMAINS
|--------------------------------------------------------------------------
*/

export async function checkAllServerDns(
  serverId,
  userId,
  options = {}
) {
  const server =
    await getOwnedServer(
      serverId,
      userId
    );

  const concurrency =
    normalizeConcurrency(
      options.concurrency
    );

  const domains =
    await Domain.find({
      server:
        server._id,
    })
      .select(
        "_id domain"
      )
      .sort({
        domain: 1,
      })
      .lean();

  /*
  |--------------------------------------------------------------------------
  | EMIT SERVER CHECK STARTED
  |--------------------------------------------------------------------------
  */

  dnsEvents.emit(
    DNS_EVENTS.SERVER_CHECK_STARTED,
    {
      serverId:
        server._id,

      total:
        domains.length,

      concurrency,
    }
  );

  /*
  |--------------------------------------------------------------------------
  | NO DOMAINS
  |--------------------------------------------------------------------------
  */

  if (
    domains.length === 0
  ) {
    const response = {
      server: {
        id:
          server._id,

        name:
          server.name,

        hostname:
          server.hostname,

        ipAddress:
          server.ipAddress,
      },

      concurrency,

      summary: {
        total: 0,

        succeeded: 0,

        failed: 0,

        correct: 0,

        incorrectTarget: 0,

        notResolved: 0,

        checkFailed: 0,
      },

      results: [],
    };

    dnsEvents.emit(
      DNS_EVENTS.SERVER_CHECK_COMPLETED,
      {
        serverId:
          server._id,

        concurrency,

        summary:
          response.summary,
      }
    );

    return response;
  }

  /*
  |--------------------------------------------------------------------------
  | BOUNDED DNS CHECKS
  |--------------------------------------------------------------------------
  */

  const boundedResults =
    await runBounded(
      domains,
      concurrency,
      async (domain) =>
        checkDomainDns(
          domain._id,
          userId
        )
    );

  const results =
    boundedResults.map(
      (
        result,
        index
      ) => {
        if (
          result.success
        ) {
          return {
            success: true,

            ...result.value,
          };
        }

        return {
          success: false,

          domainId:
            domains[index]
              ._id,

          domain:
            domains[index]
              .domain,

          error:
            result.error
              ?.message ||
            "DNS check failed.",

          code:
            result.error
              ?.code ||
            "DNS_CHECK_FAILED",
        };
      }
    );

  const summary = {
    total:
      results.length,

    succeeded: 0,

    failed: 0,

    correct: 0,

    incorrectTarget: 0,

    notResolved: 0,

    checkFailed: 0,
  };

  for (
    const result of
    results
  ) {
    if (
      !result.success
    ) {
      summary.failed += 1;

      continue;
    }

    summary.succeeded += 1;

    switch (
      result.dnsStatus
    ) {
      case "correct":
        summary.correct += 1;
        break;

      case "incorrect_target":
        summary.incorrectTarget += 1;
        break;

      case "not_resolved":
        summary.notResolved += 1;
        break;

      case "check_failed":
        summary.checkFailed += 1;
        break;

      default:
        break;
    }
  }

  const response = {
    server: {
      id:
        server._id,

      name:
        server.name,

      hostname:
        server.hostname,

      ipAddress:
        server.ipAddress,
    },

    concurrency,

    summary,

    results,
  };

  /*
  |--------------------------------------------------------------------------
  | EMIT SERVER CHECK COMPLETED
  |--------------------------------------------------------------------------
  */

  dnsEvents.emit(
    DNS_EVENTS.SERVER_CHECK_COMPLETED,
    {
      serverId:
        server._id,

      concurrency,

      summary,
    }
  );

  return response;
}

/*
|--------------------------------------------------------------------------
| DNS LOCK DEBUG STATE
|--------------------------------------------------------------------------
*/

export function getActiveDnsCheckCount() {
  return domainCheckLocks.size;
}