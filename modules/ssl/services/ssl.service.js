import Domain from "../../../models/Domain.js";
import Server from "../../../models/Server.js";

import sslManager from "../../../integrations/ssl/ssl.manager.js";

import {
  checkDomainDns,
} from "../../dns/services/dns.service.js";

import sslEvents, {
  SSL_EVENTS,
} from "../events/ssl.events.js";

import {
  requireValidSslDomain,
  requireValidAcmeEmail,
  parseCertificateMetadata,
  buildActiveSslResult,
  getCertificateExpiryState,
  shouldRenewCertificate,
} from "../helpers/ssl.helpers.js";

import {
  safeStartSslOperation,
  safeSucceedSslOperation,
  safeBlockSslOperation,
  safeFailSslOperation,
  getDomainSslOperationHistory,
} from "./ssl-operation.service.js";
/*
|--------------------------------------------------------------------------
| SSL DOMAIN OPERATION LOCKS
|--------------------------------------------------------------------------
|
| Each domain may have only one SSL lifecycle operation at a time.
|
| The settled result is retained briefly so requests arriving immediately
| after completion reuse the same operation result instead of starting a
| duplicate DNS / ACME lifecycle.
|
*/

const domainSslLocks =
  new Map();

const SSL_OPERATION_DEDUP_WINDOW_MS =
  2000;
/*
|--------------------------------------------------------------------------
| DEFAULTS
|--------------------------------------------------------------------------
*/

const DEFAULT_RENEW_ALL_CONCURRENCY =
  2;

const MAX_RENEW_ALL_CONCURRENCY =
  10;

const DEFAULT_RENEW_THRESHOLD_DAYS =
  30;

/*
|--------------------------------------------------------------------------
| SSL SERVICE ERROR
|--------------------------------------------------------------------------
*/

export class SslServiceError extends Error {
  constructor(
    message,
    code,
    statusCode = 500
  ) {
    super(message);

    this.name =
      "SslServiceError";

    this.code =
      code;

    this.statusCode =
      statusCode;
  }
}

/*
|--------------------------------------------------------------------------
| NORMALIZE CONCURRENCY
|--------------------------------------------------------------------------
*/

function normalizeConcurrency(
  value
) {
  const parsed =
    Number.parseInt(
      value,
      10
    );

  if (
    !Number.isInteger(
      parsed
    ) ||
    parsed < 1
  ) {
    return DEFAULT_RENEW_ALL_CONCURRENCY;
  }

  return Math.min(
    parsed,
    MAX_RENEW_ALL_CONCURRENCY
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
  const server =
    await Server.findOne({
      _id:
        serverId,

      createdBy:
        userId,

      isDeleted:
        false,
    })
      .select(
        "+sshKey +encryptedPassword +encryptedPassphrase"
      )
      .lean();

  if (!server) {
    throw new SslServiceError(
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
  const domain =
    await Domain.findById(
      domainId
    ).lean();

  if (!domain) {
    throw new SslServiceError(
      "Domain not found.",
      "DOMAIN_NOT_FOUND",
      404
    );
  }

  const server =
    await getOwnedServer(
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
| FORMAT SSL STATE
|--------------------------------------------------------------------------
*/

function formatSslState(
  domain,
  server = null
) {
  let expiryState =
    null;

  if (
    domain.sslExpiresAt
  ) {
    try {
      expiryState =
        getCertificateExpiryState(
          domain.sslExpiresAt
        );
    } catch {
      expiryState =
        null;
    }
  }

  const healthStatus =
    !domain.sslEnabled
      ? "disabled"
      : domain.sslStatus ===
          "failed"
        ? "failed"
        : expiryState?.expired ===
            true
          ? "expired"
          : domain.sslLastError
            ? "degraded"
            : domain.sslStatus ===
                "active"
              ? "healthy"
              : "checking";

  const healthHealthy =
    domain.sslEnabled ===
      true &&
    domain.sslStatus ===
      "active" &&
    expiryState?.expired !==
      true &&
    !domain.sslLastError;

  const driftDetected =
    domain.sslEnabled ===
      true &&
    (
      domain.sslStatus ===
        "failed" ||
      expiryState?.expired ===
        true ||
      Boolean(
        domain.sslLastError
      )
    );

  const autoRenewEnabled =
    domain.sslEnabled ===
      true &&
    (
      domain.sslProvider ??
      "letsencrypt"
    ) ===
      "letsencrypt";

  const autoRenewEligible =
    autoRenewEnabled &&
    expiryState?.daysRemaining !==
      null &&
    expiryState?.daysRemaining !==
      undefined &&
    expiryState.daysRemaining >=
      0 &&
    expiryState.daysRemaining <=
      DEFAULT_RENEW_THRESHOLD_DAYS;

  return {
    id:
      domain._id,

    domainId:
      domain._id,

    serverId:
      domain.server,

    projectId:
      domain.project ??
      null,

    domain:
      domain.domain,

    domainStatus:
      domain.status,

    dnsStatus:
      domain.dnsStatus ??
      "unchecked",

    dnsVerified:
      domain.dnsVerified ??
      false,

    sslStatus:
      domain.sslStatus ??
      "disabled",

    sslEnabled:
      domain.sslEnabled ??
      false,

    provider:
      domain.sslProvider ??
      "letsencrypt",

    issuer:
      domain.sslIssuer ??
      null,

    certificatePath:
      domain.sslCertificatePath ??
      null,

    certificateChainPath:
      domain.sslCertificateChainPath ??
      null,

    privateKeyPath:
      domain.sslPrivateKeyPath ??
      null,

    fullChainPath:
      domain.sslFullChainPath ??
      null,

    serialNumber:
      domain.sslSerialNumber ??
      null,

    issuedAt:
      domain.sslIssuedAt ??
      null,

    expiresAt:
      domain.sslExpiresAt ??
      null,

    renewedAt:
      domain.sslRenewedAt ??
      null,

    revokedAt:
      domain.sslRevokedAt ??
      null,

    checkedAt:
      domain.sslLastCheckedAt ??
      null,

    lastAttemptAt:
      domain.sslLastAttemptAt ??
      null,

    daysRemaining:
      expiryState
        ?.daysRemaining ??
      null,

    expired:
      expiryState
        ?.expired ??
      null,

    error:
      domain.sslLastError ??
      null,

    /*
    |--------------------------------------------------------------------------
    | SSL HEALTH PROJECTION
    |--------------------------------------------------------------------------
    */

    health: {
      status:
        healthStatus,

      healthy:
        healthHealthy,

      driftDetected,

      lastCheckedAt:
        domain.sslLastCheckedAt ??
        null,

      error:
        domain.sslLastError ??
        null,
    },

    /*
    |--------------------------------------------------------------------------
    | AUTO RENEW PROJECTION
    |--------------------------------------------------------------------------
    */

    autoRenew: {
      enabled:
        autoRenewEnabled,

      eligible:
        autoRenewEligible,

      thresholdDays:
        DEFAULT_RENEW_THRESHOLD_DAYS,

      daysRemaining:
        expiryState
          ?.daysRemaining ??
        null,

      lastRenewedAt:
        domain.sslRenewedAt ??
        null,
    },

    server:
      server
        ? {
            id:
              server._id,

            name:
              server.name,

            hostname:
              server.hostname,

            ipAddress:
              server.ipAddress,
          }
        : null,
  };
}

/*
|--------------------------------------------------------------------------
| PERSIST SSL STATE
|--------------------------------------------------------------------------
|
| SSL-only fields.
|
| NEVER write:
|
| - status
| - lastError
| - dnsStatus
| - dnsLastError
|
*/

async function persistSslState(
  domainId,
  update
) {
  const domain =
    await Domain.findByIdAndUpdate(
      domainId,
      {
        $set:
          update,
      },
      {
        new:
          true,

        runValidators:
          true,
      }
    ).lean();

  if (!domain) {
    throw new SslServiceError(
      "Domain disappeared while saving SSL state.",
      "DOMAIN_NOT_FOUND",
      404
    );
  }

  return domain;
}

/*
|--------------------------------------------------------------------------
| PERSIST SSL FAILURE
|--------------------------------------------------------------------------
*/

async function persistSslFailure(
  domainId,
  error,
  attemptedAt
) {
  return persistSslState(
    domainId,
    {
      sslStatus:
        "failed",

      sslLastAttemptAt:
        attemptedAt,

      sslLastCheckedAt:
        attemptedAt,

      sslLastError:
        error?.message ||
        "SSL operation failed.",
    }
  );
}

/*
|--------------------------------------------------------------------------
| EMIT DOMAIN UPDATED
|--------------------------------------------------------------------------
*/

function emitDomainUpdated(
  domain,
  server
) {
  const state =
    formatSslState(
      domain,
      server
    );

  sslEvents.emit(
    SSL_EVENTS.DOMAIN_UPDATED,
    state
  );

  return state;
}

/*
|--------------------------------------------------------------------------
| RUN DOMAIN SSL LOCKED
|--------------------------------------------------------------------------
|
| Provides:
|
| 1. In-flight request coalescing.
| 2. Short settled-result deduplication.
| 3. Shared success result.
| 4. Shared failure result.
|
| The operation type is part of the lock identity.
|
| This prevents:
|
| issue -> issue duplication
| renew -> renew duplication
| revoke -> revoke duplication
|
| Different SSL lifecycle operations still serialize on the domain.
|
*/

async function runDomainSslLocked(
  domainId,
  operationName,
  operation
) {
  const lockKey =
    String(domainId);

  const now =
    Date.now();

  const existingLock =
    domainSslLocks.get(
      lockKey
    );

  if (existingLock) {
    /*
    |--------------------------------------------------------------------------
    | ACTIVE OPERATION
    |--------------------------------------------------------------------------
    */

    if (
      existingLock.state ===
      "running"
    ) {
      return existingLock.promise;
    }

    /*
    |--------------------------------------------------------------------------
    | RECENT SETTLED OPERATION
    |--------------------------------------------------------------------------
    */

    const age =
      now -
      existingLock.settledAt;

    if (
      existingLock.operationName ===
        operationName &&
      age <=
        SSL_OPERATION_DEDUP_WINDOW_MS
    ) {
      return existingLock.promise;
    }

    /*
    |--------------------------------------------------------------------------
    | EXPIRED SETTLED LOCK
    |--------------------------------------------------------------------------
    */

    domainSslLocks.delete(
      lockKey
    );
  }

  const lock = {
    operationName,

    state:
      "running",

    startedAt:
      now,

    settledAt:
      null,

    promise:
      null,

    cleanupTimer:
      null,
  };

  const promise =
    Promise.resolve()
      .then(
        operation
      )
      .finally(
        () => {
          lock.state =
            "settled";

          lock.settledAt =
            Date.now();

          lock.cleanupTimer =
            setTimeout(
              () => {
                const currentLock =
                  domainSslLocks.get(
                    lockKey
                  );

                if (
                  currentLock ===
                  lock
                ) {
                  domainSslLocks.delete(
                    lockKey
                  );
                }
              },
              SSL_OPERATION_DEDUP_WINDOW_MS
            );

          lock.cleanupTimer.unref?.();
        }
      );

  lock.promise =
    promise;

  domainSslLocks.set(
    lockKey,
    lock
  );

  return promise;
}

/*
|--------------------------------------------------------------------------
| VERIFY SSL RUNTIME REQUIREMENTS
|--------------------------------------------------------------------------
*/

async function verifyRuntimeRequirements(
  server
) {
  const certbot =
    await sslManager.checkCertbot(
      server
    );

  if (
    !certbot.installed
  ) {
    throw new SslServiceError(
      certbot.error ||
        "Certbot is not installed on the server.",
      "CERTBOT_NOT_INSTALLED",
      422
    );
  }

  const nginx =
    await sslManager.checkNginx(
      server
    );

  if (
    !nginx.installed
  ) {
    throw new SslServiceError(
      nginx.error ||
        "Nginx is not installed on the server.",
      "NGINX_NOT_INSTALLED",
      422
    );
  }

  await sslManager.testNginx(
    server
  );
}

/*
|--------------------------------------------------------------------------
| GET DOMAIN SSL STATE
|--------------------------------------------------------------------------
*/

export async function getDomainSslState(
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

  return formatSslState(
    domain,
    server
  );
}


/*
|--------------------------------------------------------------------------
| GET OWNED DOMAIN SSL OPERATION HISTORY
|--------------------------------------------------------------------------
*/

export async function getOwnedDomainSslOperationHistory(
  domainId,
  userId,
  options = {}
) {
  const {
    domain,
  } = await getOwnedDomain(
    domainId,
    userId
  );

  const operations =
    await getDomainSslOperationHistory(
      domain._id,
      {
        limit:
          options.limit,
      }
    );

  return {
    domainId:
      domain._id,

    serverId:
      domain.server,

    domain:
      domain.domain,

    total:
      operations.length,

    operations,
  };
}
/*
|--------------------------------------------------------------------------
| ISSUE DOMAIN SSL
|--------------------------------------------------------------------------
*/

export async function issueDomainSsl(
  domainId,
  userId,
  options = {}
) {
  return runDomainSslLocked(
    domainId,
    "issue",
    async () => {
      const {
        domain,
        server,
      } = await getOwnedDomain(
        domainId,
        userId
      );

      const sslDomain =
        requireValidSslDomain(
          domain.domain
        );

      const email =
        requireValidAcmeEmail(
          options.email
        );

      const attemptedAt =
        new Date();

      let sslOperation =
        null;

      try {
        /*
        |--------------------------------------------------------------------------
        | START SSL OPERATION AUDIT
        |--------------------------------------------------------------------------
        */

        sslOperation =
          await safeStartSslOperation({
            serverId:
              domain.server,

            domainId:
              domain._id,

            userId:
              Object.prototype.hasOwnProperty.call(
                options,
                "auditUserId"
              )
                ? options.auditUserId
                : userId ?? null,

            domainName:
              sslDomain,

            operation:
              "issue",

            trigger:
              options.trigger ??
              "manual",

            previousSerialNumber:
              domain.sslSerialNumber ??
              null,

            previousExpiresAt:
              domain.sslExpiresAt ??
              null,
          });

        /*
        |--------------------------------------------------------------------------
        | CHECK DOMAIN RUNTIME
        |--------------------------------------------------------------------------
        */

        if (
          domain.status !==
          "active"
        ) {
          throw new SslServiceError(
            "Domain runtime must be active before SSL can be issued.",
            "DOMAIN_NOT_ACTIVE",
            409
          );
        }

        /*
        |--------------------------------------------------------------------------
        | MARK CHECKING DNS
        |--------------------------------------------------------------------------
        */

        await persistSslState(
          domain._id,
          {
            sslStatus:
              "checking_dns",

            sslLastAttemptAt:
              attemptedAt,

            sslLastError:
              null,
          }
        );

        sslEvents.emit(
          SSL_EVENTS.DOMAIN_CHECKING_DNS,
          {
            domainId:
              domain._id,

            serverId:
              domain.server,

            domain:
              sslDomain,

            sslStatus:
              "checking_dns",
          }
        );

        /*
        |--------------------------------------------------------------------------
        | FRESH DNS CHECK
        |--------------------------------------------------------------------------
        */

        const dnsState =
          await checkDomainDns(
            domain._id,
            userId
          );

        if (
          dnsState.dnsStatus !==
            "correct" ||
          !dnsState.dnsVerified
        ) {
          const blockedDomain =
            await persistSslState(
              domain._id,
              {
                sslStatus:
                  "blocked_waiting_for_dns",

                sslEnabled:
                  false,

                sslLastCheckedAt:
                  new Date(),

                sslLastError:
                  "SSL issuance is blocked until public DNS points to this server.",
              }
            );

          const blockedState =
            formatSslState(
              blockedDomain,
              server
            );

          sslEvents.emit(
            SSL_EVENTS.DOMAIN_BLOCKED,
            blockedState
          );

          sslEvents.emit(
            SSL_EVENTS.DOMAIN_UPDATED,
            blockedState
          );

          await safeBlockSslOperation(
            sslOperation?._id,
            blockedState
          );

          return blockedState;
        }

        /*
        |--------------------------------------------------------------------------
        | VERIFY VPS REQUIREMENTS
        |--------------------------------------------------------------------------
        */

        await verifyRuntimeRequirements(
          server
        );

        /*
        |--------------------------------------------------------------------------
        | MARK ISSUING
        |--------------------------------------------------------------------------
        */

        await persistSslState(
          domain._id,
          {
            sslStatus:
              "issuing",

            sslLastError:
              null,
          }
        );

        sslEvents.emit(
          SSL_EVENTS.DOMAIN_ISSUING,
          {
            domainId:
              domain._id,

            serverId:
              domain.server,

            domain:
              sslDomain,

            sslStatus:
              "issuing",
          }
        );

        /*
        |--------------------------------------------------------------------------
        | CERTBOT ISSUE
        |--------------------------------------------------------------------------
        */

        await sslManager.issueCertificate(
          server,
          {
            domain:
              sslDomain,

            email,
          }
        );

        /*
        |--------------------------------------------------------------------------
        | VERIFY CERTIFICATE FILES
        |--------------------------------------------------------------------------
        */

        const certificateExists =
          await sslManager
            .certificateExists(
              server,
              {
                domain:
                  sslDomain,
              }
            );

        if (
          !certificateExists
        ) {
          throw new SslServiceError(
            "Certbot completed but certificate files were not found.",
            "CERTIFICATE_FILES_NOT_FOUND",
            500
          );
        }

        /*
        |--------------------------------------------------------------------------
        | READ CERTIFICATE METADATA
        |--------------------------------------------------------------------------
        */

        const metadataResult =
          await sslManager
            .readCertificateMetadata(
              server,
              {
                domain:
                  sslDomain,
              }
            );

        const metadata =
          parseCertificateMetadata(
            metadataResult.stdout
          );

        /*
        |--------------------------------------------------------------------------
        | VERIFY NGINX SSL CONFIG
        |--------------------------------------------------------------------------
        */

        const nginxSslConfigured =
          await sslManager
            .verifyNginxSslConfig(
              server,
              {
                domain:
                  sslDomain,
              }
            );

        if (
          !nginxSslConfigured
        ) {
          throw new SslServiceError(
            "Certificate exists but Nginx does not reference the expected certificate paths.",
            "NGINX_SSL_CONFIG_NOT_FOUND",
            500
          );
        }

        await sslManager.testNginx(
          server
        );

        await sslManager.reloadNginx(
          server
        );

        /*
        |--------------------------------------------------------------------------
        | PERSIST ACTIVE SSL
        |--------------------------------------------------------------------------
        */

        const checkedAt =
          new Date();

        const activeResult =
          buildActiveSslResult({
            domain:
              sslDomain,

            metadata,

            renewed:
              false,

            checkedAt,
          });

        const activeDomain =
          await persistSslState(
            domain._id,
            {
              ...activeResult,

              sslRevokedAt:
                null,

              sslLastAttemptAt:
                attemptedAt,
            }
          );

        const activeState =
          emitDomainUpdated(
            activeDomain,
            server
          );

        await safeSucceedSslOperation(
          sslOperation?._id,
          activeState
        );

        return activeState;
      } catch (error) {
        const failedDomain =
          await persistSslFailure(
            domain._id,
            error,
            attemptedAt
          );

        emitDomainUpdated(
          failedDomain,
          server
        );

        await safeFailSslOperation(
          sslOperation?._id,
          error
        );

        throw error;
      }
    }
  );
}
/*
|--------------------------------------------------------------------------
| RENEW DOMAIN SSL
|--------------------------------------------------------------------------
*/
export async function renewDomainSsl(
  domainId,
  userId,
  options = {}
) {
  return runDomainSslLocked(
    domainId,
    "renew",
    async () => {
      const {
        domain,
        server,
      } = await getOwnedDomain(
        domainId,
        userId
      );

      const sslDomain =
        requireValidSslDomain(
          domain.domain
        );

      const attemptedAt =
        new Date();

      let sslOperation =
        null;

      try {
        /*
        |--------------------------------------------------------------------------
        | VERIFY ACTIVE MANAGED CERTIFICATE
        |--------------------------------------------------------------------------
        */

        if (
          !domain.sslEnabled ||
          !domain.sslExpiresAt
        ) {
          throw new SslServiceError(
            "Domain does not have an active managed certificate.",
            "SSL_NOT_ACTIVE",
            409
          );
        }

        const force =
          options.force ===
          true;

        /*
        |--------------------------------------------------------------------------
        | CHECK RENEWAL ELIGIBILITY
        |--------------------------------------------------------------------------
        */

        if (
          !force &&
          !shouldRenewCertificate(
            domain.sslExpiresAt,
            DEFAULT_RENEW_THRESHOLD_DAYS
          )
        ) {
          return formatSslState(
            domain,
            server
          );
        }

        /*
        |--------------------------------------------------------------------------
        | START SSL OPERATION AUDIT
        |--------------------------------------------------------------------------
        */

        sslOperation =
          await safeStartSslOperation({
            serverId:
              domain.server,

            domainId:
              domain._id,

            userId:
              Object.prototype.hasOwnProperty.call(
                options,
                "auditUserId"
              )
                ? options.auditUserId
                : userId ?? null,

            domainName:
              sslDomain,

            operation:
              "renew",

            trigger:
              options.trigger ??
              "manual",

            previousSerialNumber:
              domain.sslSerialNumber ??
              null,

            previousExpiresAt:
              domain.sslExpiresAt ??
              null,
          });

        /*
        |--------------------------------------------------------------------------
        | FRESH DNS CHECK
        |--------------------------------------------------------------------------
        */

        const dnsState =
          await checkDomainDns(
            domain._id,
            userId
          );

        if (
          dnsState.dnsStatus !==
            "correct" ||
          !dnsState.dnsVerified
        ) {
          const blockedDomain =
            await persistSslState(
              domain._id,
              {
                sslStatus:
                  "blocked_waiting_for_dns",

                sslLastAttemptAt:
                  attemptedAt,

                sslLastCheckedAt:
                  new Date(),

                sslLastError:
                  "SSL renewal is blocked until public DNS points to this server.",
              }
            );

          const blockedState =
            formatSslState(
              blockedDomain,
              server
            );

          sslEvents.emit(
            SSL_EVENTS.DOMAIN_BLOCKED,
            blockedState
          );

          sslEvents.emit(
            SSL_EVENTS.DOMAIN_UPDATED,
            blockedState
          );

          await safeBlockSslOperation(
            sslOperation?._id,
            blockedState
          );

          return blockedState;
        }

        /*
        |--------------------------------------------------------------------------
        | VERIFY VPS REQUIREMENTS
        |--------------------------------------------------------------------------
        */

        await verifyRuntimeRequirements(
          server
        );

        /*
        |--------------------------------------------------------------------------
        | MARK RENEWING
        |--------------------------------------------------------------------------
        */

        await persistSslState(
          domain._id,
          {
            sslStatus:
              "renewing",

            sslLastAttemptAt:
              attemptedAt,

            sslLastError:
              null,
          }
        );

        sslEvents.emit(
          SSL_EVENTS.DOMAIN_RENEWING,
          {
            domainId:
              domain._id,

            serverId:
              domain.server,

            domain:
              sslDomain,

            sslStatus:
              "renewing",
          }
        );

        /*
        |--------------------------------------------------------------------------
        | CERTBOT RENEW
        |--------------------------------------------------------------------------
        */

        await sslManager.renewCertificate(
          server,
          {
            domain:
              sslDomain,
          }
        );

        /*
        |--------------------------------------------------------------------------
        | READ CERTIFICATE METADATA
        |--------------------------------------------------------------------------
        */

        const metadataResult =
          await sslManager
            .readCertificateMetadata(
              server,
              {
                domain:
                  sslDomain,
              }
            );

        const metadata =
          parseCertificateMetadata(
            metadataResult.stdout
          );

        /*
        |--------------------------------------------------------------------------
        | VERIFY NGINX
        |--------------------------------------------------------------------------
        */

        await sslManager.testNginx(
          server
        );

        await sslManager.reloadNginx(
          server
        );

        /*
        |--------------------------------------------------------------------------
        | PERSIST ACTIVE SSL
        |--------------------------------------------------------------------------
        */

        const checkedAt =
          new Date();

        const activeResult =
          buildActiveSslResult({
            domain:
              sslDomain,

            metadata,

            renewed:
              true,

            checkedAt,
          });

        const activeDomain =
          await persistSslState(
            domain._id,
            {
              ...activeResult,

              sslLastAttemptAt:
                attemptedAt,
            }
          );

        const activeState =
          emitDomainUpdated(
            activeDomain,
            server
          );

        await safeSucceedSslOperation(
          sslOperation?._id,
          activeState
        );

        return activeState;
      } catch (error) {
        const failedDomain =
          await persistSslFailure(
            domain._id,
            error,
            attemptedAt
          );

        emitDomainUpdated(
          failedDomain,
          server
        );

        await safeFailSslOperation(
          sslOperation?._id,
          error
        );

        throw error;
      }
    }
  );
}
/*
|--------------------------------------------------------------------------
| REVOKE DOMAIN SSL
|--------------------------------------------------------------------------
*/

export async function revokeDomainSsl(
  domainId,
  userId,
  options = {}
) {
  return runDomainSslLocked(
    domainId,
    "revoke",
    async () => {
      const {
        domain,
        server,
      } = await getOwnedDomain(
        domainId,
        userId
      );

      const sslDomain =
        requireValidSslDomain(
          domain.domain
        );

      const attemptedAt =
        new Date();

      let sslOperation =
        null;

      try {
        /*
        |--------------------------------------------------------------------------
        | VERIFY ACTIVE SSL
        |--------------------------------------------------------------------------
        */

        if (
          !domain.sslEnabled
        ) {
          throw new SslServiceError(
            "Domain SSL is not active.",
            "SSL_NOT_ACTIVE",
            409
          );
        }

        /*
        |--------------------------------------------------------------------------
        | START SSL OPERATION AUDIT
        |--------------------------------------------------------------------------
        */

        sslOperation =
          await safeStartSslOperation({
            serverId:
              domain.server,

            domainId:
              domain._id,

            userId:
              Object.prototype.hasOwnProperty.call(
                options,
                "auditUserId"
              )
                ? options.auditUserId
                : userId ?? null,

            domainName:
              sslDomain,

            operation:
              "revoke",

            trigger:
              options.trigger ??
              "manual",

            previousSerialNumber:
              domain.sslSerialNumber ??
              null,

            previousExpiresAt:
              domain.sslExpiresAt ??
              null,
          });

        /*
        |--------------------------------------------------------------------------
        | MARK REVOKING
        |--------------------------------------------------------------------------
        */

        await persistSslState(
          domain._id,
          {
            sslStatus:
              "revoking",

            sslLastAttemptAt:
              attemptedAt,

            sslLastError:
              null,
          }
        );

        sslEvents.emit(
          SSL_EVENTS.DOMAIN_REVOKING,
          {
            domainId:
              domain._id,

            serverId:
              domain.server,

            domain:
              sslDomain,

            sslStatus:
              "revoking",
          }
        );

        /*
        |--------------------------------------------------------------------------
        | REVOKE CERTIFICATE
        |--------------------------------------------------------------------------
        */

        await sslManager.revokeCertificate(
          server,
          {
            domain:
              sslDomain,
          }
        );

        /*
        |--------------------------------------------------------------------------
        | DELETE CERTIFICATE
        |--------------------------------------------------------------------------
        */

        await sslManager.deleteCertificate(
          server,
          {
            domain:
              sslDomain,
          }
        );

        /*
        |--------------------------------------------------------------------------
        | VERIFY NGINX
        |--------------------------------------------------------------------------
        */

        await sslManager.testNginx(
          server
        );

        await sslManager.reloadNginx(
          server
        );

        /*
        |--------------------------------------------------------------------------
        | PERSIST REVOKED SSL STATE
        |--------------------------------------------------------------------------
        */

        const revokedAt =
          new Date();

        const revokedDomain =
          await persistSslState(
            domain._id,
            {
              sslStatus:
                "disabled",

              sslEnabled:
                false,

              sslIssuer:
                null,

              sslCertificatePath:
                null,

              sslCertificateChainPath:
                null,

              sslPrivateKeyPath:
                null,

              sslFullChainPath:
                null,

              sslSerialNumber:
                null,

              sslIssuedAt:
                null,

              sslExpiresAt:
                null,

              sslRenewedAt:
                null,

              sslRevokedAt:
                revokedAt,

              sslLastCheckedAt:
                revokedAt,

              sslLastAttemptAt:
                attemptedAt,

              sslLastError:
                null,
            }
          );

        const revokedState =
          emitDomainUpdated(
            revokedDomain,
            server
          );

        await safeSucceedSslOperation(
          sslOperation?._id,
          revokedState
        );

        return revokedState;
      } catch (error) {
        const failedDomain =
          await persistSslFailure(
            domain._id,
            error,
            attemptedAt
          );

        emitDomainUpdated(
          failedDomain,
          server
        );

        await safeFailSslOperation(
          sslOperation?._id,
          error
        );

        throw error;
      }
    }
  );
}

/*
|--------------------------------------------------------------------------
| GET SERVER SSL STATE
|--------------------------------------------------------------------------
*/

export async function getServerSslState(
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
      server:
        server._id,
    })
      .sort({
        isPrimary:
          -1,

        domain:
          1,
      })
      .lean();

  const formattedDomains =
    domains.map(
      (domain) =>
        formatSslState(
          domain,
          server
        )
    );

  const summary = {
    total:
      formattedDomains.length,

    disabled:
      0,

    pending:
      0,

    checkingDns:
      0,

    blockedWaitingForDns:
      0,

    issuing:
      0,

    active:
      0,

    renewing:
      0,

    revoking:
      0,

    expired:
      0,

    failed:
      0,

    expiringWithin30Days:
      0,

    healthy:
      0,

    degraded:
      0,

    drifted:
      0,

    healthFailed:
      0,

    healthChecking:
      0,

    autoRenewEnabled:
      0,

    autoRenewEligible:
      0,
  };

  for (
    const domain of
    formattedDomains
  ) {
    /*
    |--------------------------------------------------------------------------
    | SSL LIFECYCLE SUMMARY
    |--------------------------------------------------------------------------
    */

    switch (
      domain.sslStatus
    ) {
      case "disabled":
        summary.disabled +=
          1;
        break;

      case "pending":
        summary.pending +=
          1;
        break;

      case "checking_dns":
        summary.checkingDns +=
          1;
        break;

      case "blocked_waiting_for_dns":
        summary.blockedWaitingForDns +=
          1;
        break;

      case "issuing":
        summary.issuing +=
          1;
        break;

      case "active":
        summary.active +=
          1;
        break;

      case "renewing":
        summary.renewing +=
          1;
        break;

      case "revoking":
        summary.revoking +=
          1;
        break;

      case "expired":
        summary.expired +=
          1;
        break;

      case "failed":
        summary.failed +=
          1;
        break;

      default:
        summary.disabled +=
          1;
        break;
    }

    /*
    |--------------------------------------------------------------------------
    | EXPIRY SUMMARY
    |--------------------------------------------------------------------------
    */

    if (
      domain.daysRemaining !==
        null &&
      domain.daysRemaining >=
        0 &&
      domain.daysRemaining <=
        DEFAULT_RENEW_THRESHOLD_DAYS
    ) {
      summary.expiringWithin30Days +=
        1;
    }

    /*
    |--------------------------------------------------------------------------
    | SSL HEALTH SUMMARY
    |--------------------------------------------------------------------------
    */

    switch (
      domain.health.status
    ) {
      case "healthy":
        summary.healthy +=
          1;
        break;

      case "degraded":
        summary.degraded +=
          1;
        break;

      case "failed":
      case "expired":
        summary.healthFailed +=
          1;
        break;

      case "checking":
        summary.healthChecking +=
          1;
        break;

      default:
        break;
    }

    if (
      domain.health
        .driftDetected
    ) {
      summary.drifted +=
        1;
    }

    /*
    |--------------------------------------------------------------------------
    | AUTO RENEW SUMMARY
    |--------------------------------------------------------------------------
    */

    if (
      domain.autoRenew.enabled
    ) {
      summary.autoRenewEnabled +=
        1;
    }

    if (
      domain.autoRenew.eligible
    ) {
      summary.autoRenewEligible +=
        1;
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
| RUN BOUNDED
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

  let nextIndex =
    0;

  async function runner() {
    while (true) {
      const currentIndex =
        nextIndex;

      nextIndex +=
        1;

      if (
        currentIndex >=
        items.length
      ) {
        return;
      }

      try {
        results[currentIndex] = {
          success:
            true,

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
          success:
            false,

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
      () =>
        runner()
    )
  );

  return results;
}

/*
|--------------------------------------------------------------------------
| RENEW ALL SERVER CERTIFICATES
|--------------------------------------------------------------------------
*/

export async function renewAllServerSsl(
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

  const force =
    options.force ===
    true;

  const domains =
    await Domain.find({
      server:
        server._id,

      sslEnabled:
        true,

      sslExpiresAt: {
        $ne:
          null,
      },
    })
      .select(
        "_id domain sslExpiresAt"
      )
      .sort({
        sslExpiresAt:
          1,
      })
      .lean();

  const eligibleDomains =
    force
      ? domains
      : domains.filter(
          (domain) =>
            shouldRenewCertificate(
              domain.sslExpiresAt,
              DEFAULT_RENEW_THRESHOLD_DAYS
            )
        );

  sslEvents.emit(
    SSL_EVENTS.SERVER_RENEW_STARTED,
    {
      serverId:
        server._id,

      total:
        eligibleDomains.length,

      concurrency,

      force,
    }
  );

  const boundedResults =
    await runBounded(
      eligibleDomains,
      concurrency,
      async (domain) =>
        renewDomainSsl(
          domain._id,
          userId,
          {
            force,

            trigger:
              "renew_all",

            auditUserId:
              userId,
          }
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
            success:
              true,

            ...result.value,
          };
        }

        return {
          success:
            false,

          domainId:
            eligibleDomains[
              index
            ]._id,

          domain:
            eligibleDomains[
              index
            ].domain,

          error:
            result.error
              ?.message ||
            "SSL renewal failed.",

          code:
            result.error
              ?.code ||
            "SSL_RENEW_FAILED",
        };
      }
    );

  const summary = {
    total:
      results.length,

    succeeded:
      results.filter(
        (result) =>
          result.success
      ).length,

    failed:
      results.filter(
        (result) =>
          !result.success
      ).length,

    active:
      results.filter(
        (result) =>
          result.success &&
          result.sslStatus ===
            "active"
      ).length,

    blockedWaitingForDns:
      results.filter(
        (result) =>
          result.success &&
          result.sslStatus ===
            "blocked_waiting_for_dns"
      ).length,
  };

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

    force,

    summary,

    results,
  };

  sslEvents.emit(
    SSL_EVENTS.SERVER_RENEW_COMPLETED,
    {
      serverId:
        server._id,

      concurrency,

      force,

      summary,
    }
  );

  return response;
}

/*
|--------------------------------------------------------------------------
| SSL LOCK DEBUG STATE
|--------------------------------------------------------------------------
*/

export function getActiveSslLockCount() {
  let count =
    0;

  for (
    const lock of
    domainSslLocks.values()
  ) {
    if (
      lock.state ===
      "running"
    ) {
      count +=
        1;
    }
  }

  return count;
}

export function getSslLockStats() {
  return {
    total:
      domainSslLocks.size,

    running:
      [
        ...domainSslLocks.values(),
      ].filter(
        (lock) =>
          lock.state ===
          "running"
      ).length,

    settled:
      [
        ...domainSslLocks.values(),
      ].filter(
        (lock) =>
          lock.state ===
          "settled"
      ).length,

    locks:
      [
        ...domainSslLocks.entries(),
      ].map(
        (
          [
            domainId,
            lock,
          ]
        ) => ({
          domainId,

          operationName:
            lock.operationName,

          state:
            lock.state,

          startedAt:
            new Date(
              lock.startedAt
            ),

          settledAt:
            lock.settledAt
              ? new Date(
                  lock.settledAt
                )
              : null,
        })
      ),
  };
}