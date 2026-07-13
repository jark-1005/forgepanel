import Domain from "../../../models/Domain.js";
import Server from "../../../models/Server.js";

import sslManager from "../../../integrations/ssl/ssl.manager.js";
import serverRepository from "../../servers/repositories/server.repository.js";
import {
  parseCertificateMetadata,
  getCertificateExpiryState,
} from "../helpers/ssl.helpers.js";

import sslEvents, {
  SSL_EVENTS,
} from "../events/ssl.events.js";

import sslHealthConfig from "../config/ssl-health.config.js";

/*
|--------------------------------------------------------------------------
| RUN WITH BOUNDED CONCURRENCY
|--------------------------------------------------------------------------
*/

async function runWithConcurrency(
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

  async function consume() {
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
        results[
          currentIndex
        ] = {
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
        results[
          currentIndex
        ] = {
          success:
            false,

          error,
        };
      }
    }
  }

  const workerCount =
    Math.min(
      Math.max(
        1,
        concurrency
      ),
      items.length
    );

  await Promise.all(
    Array.from(
      {
        length:
          workerCount,
      },
      () =>
        consume()
    )
  );

  return results;
}

/*
|--------------------------------------------------------------------------
| FORMAT SSL HEALTH RESULT
|--------------------------------------------------------------------------
*/

function buildHealthResult({
  domain,
  healthy,
  status,
  error = null,
  drift = [],
  metadata = null,
}) {
  return {
    domainId:
      domain._id,

    serverId:
      domain.server,

    domain:
      domain.domain,

    healthy,

    status,

    drift,

    metadata,

    error,

    checkedAt:
      new Date(),
  };
}

/*
|--------------------------------------------------------------------------
| RECONCILE ONE DOMAIN SSL
|--------------------------------------------------------------------------
*/

export async function reconcileDomainSslHealth(
  domain
) {
  const checkedAt =
    new Date();

 const server =
  await serverRepository
    .findByIdWithCredentials(
      domain.server
    );

if (!server) {
  throw new Error(
    "SSL health server was not found."
  );
}

  const drift = [];

  /*
  |--------------------------------------------------------------------------
  | CHECK CERTIFICATE FILES
  |--------------------------------------------------------------------------
  */

  const certificateExists =
    await sslManager
      .certificateExists(
        server,
        {
          domain:
            domain.domain,
        }
      );

  if (
    !certificateExists
  ) {
    const errorMessage =
      "SSL certificate files are missing on the server.";

    const updatedDomain =
      await Domain.findByIdAndUpdate(
        domain._id,
        {
          $set: {
            sslStatus:
              "failed",

            sslLastCheckedAt:
              checkedAt,

            sslLastError:
              errorMessage,
          },
        },
        {
          returnDocument:
            "after",
        }
      );

    const result =
      buildHealthResult({
        domain:
          updatedDomain,

        healthy:
          false,

        status:
          "failed",

        drift: [
          "certificate_files_missing",
        ],

        error:
          errorMessage,
      });

    sslEvents.emit(
      SSL_EVENTS.DOMAIN_UPDATED,
      result
    );

    return result;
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
            domain.domain,
        }
      );

  const metadata =
    parseCertificateMetadata(
      metadataResult.stdout
    );

  const expiryState =
    getCertificateExpiryState(
      metadata.expiresAt
    );

  /*
  |--------------------------------------------------------------------------
  | CHECK EXPIRY
  |--------------------------------------------------------------------------
  */

  if (
    expiryState.expired
  ) {
    drift.push(
      "certificate_expired"
    );
  }

  /*
  |--------------------------------------------------------------------------
  | CHECK SERIAL NUMBER DRIFT
  |--------------------------------------------------------------------------
  */

  if (
    domain.sslSerialNumber &&
    metadata.serialNumber &&
    domain.sslSerialNumber !==
      metadata.serialNumber
  ) {
    drift.push(
      "serial_number_mismatch"
    );
  }

  /*
  |--------------------------------------------------------------------------
  | CHECK EXPIRY DATE DRIFT
  |--------------------------------------------------------------------------
  */

  const storedExpiry =
    domain.sslExpiresAt
      ? new Date(
          domain.sslExpiresAt
        ).getTime()
      : null;

  const actualExpiry =
    metadata.expiresAt
      ? new Date(
          metadata.expiresAt
        ).getTime()
      : null;

  if (
    storedExpiry !==
    actualExpiry
  ) {
    drift.push(
      "expiry_date_mismatch"
    );
  }

  /*
  |--------------------------------------------------------------------------
  | CHECK NGINX SSL CONFIG
  |--------------------------------------------------------------------------
  */

  const nginxSslConfigured =
    await sslManager
      .verifyNginxSslConfig(
        server,
        {
          domain:
            domain.domain,
        }
      );

  if (
    !nginxSslConfigured
  ) {
    drift.push(
      "nginx_ssl_config_missing"
    );
  }

  /*
  |--------------------------------------------------------------------------
  | EXPIRED CERTIFICATE
  |--------------------------------------------------------------------------
  */

  if (
    expiryState.expired
  ) {
    const errorMessage =
      "SSL certificate has expired.";

    const updatedDomain =
      await Domain.findByIdAndUpdate(
        domain._id,
        {
          $set: {
            sslStatus:
              "expired",

            sslIssuer:
              metadata.issuer,

            sslSerialNumber:
              metadata.serialNumber,

            sslIssuedAt:
              metadata.issuedAt,

            sslExpiresAt:
              metadata.expiresAt,

            sslLastCheckedAt:
              checkedAt,

            sslLastError:
              errorMessage,
          },
        },
        {
          returnDocument:
            "after",
        }
      );

    const result =
      buildHealthResult({
        domain:
          updatedDomain,

        healthy:
          false,

        status:
          "expired",

        drift,

        metadata,

        error:
          errorMessage,
      });

    sslEvents.emit(
      SSL_EVENTS.DOMAIN_UPDATED,
      result
    );

    return result;
  }

  /*
  |--------------------------------------------------------------------------
  | NGINX CONFIG DRIFT
  |--------------------------------------------------------------------------
  */

  if (
    !nginxSslConfigured
  ) {
    const errorMessage =
      "Nginx does not reference the expected SSL certificate paths.";

    const updatedDomain =
      await Domain.findByIdAndUpdate(
        domain._id,
        {
          $set: {
            sslStatus:
              "failed",

            sslIssuer:
              metadata.issuer,

            sslSerialNumber:
              metadata.serialNumber,

            sslIssuedAt:
              metadata.issuedAt,

            sslExpiresAt:
              metadata.expiresAt,

            sslLastCheckedAt:
              checkedAt,

            sslLastError:
              errorMessage,
          },
        },
        {
          returnDocument:
            "after",
        }
      );

    const result =
      buildHealthResult({
        domain:
          updatedDomain,

        healthy:
          false,

        status:
          "failed",

        drift,

        metadata,

        error:
          errorMessage,
      });

    sslEvents.emit(
      SSL_EVENTS.DOMAIN_UPDATED,
      result
    );

    return result;
  }

  /*
  |--------------------------------------------------------------------------
  | HEALTHY / METADATA RECONCILIATION
  |--------------------------------------------------------------------------
  |
  | The certificate on the VPS is the runtime source of truth.
  |
  | If Certbot or an administrator renewed the certificate outside
  | ForgePanel, serial and expiry metadata are reconciled here.
  |
  */

  const updatedDomain =
    await Domain.findByIdAndUpdate(
      domain._id,
      {
        $set: {
          sslStatus:
            "active",

          sslEnabled:
            true,

          sslIssuer:
            metadata.issuer,

          sslSerialNumber:
            metadata.serialNumber,

          sslIssuedAt:
            metadata.issuedAt,

          sslExpiresAt:
            metadata.expiresAt,

          sslLastCheckedAt:
            checkedAt,

          sslLastError:
            null,
        },
      },
      {
        returnDocument:
          "after",
      }
    );

  const result =
    buildHealthResult({
      domain:
        updatedDomain,

      healthy:
        true,

      status:
        "active",

      drift,

      metadata,

      error:
        null,
    });

  sslEvents.emit(
    SSL_EVENTS.DOMAIN_UPDATED,
    result
  );

  return result;
}

/*
|--------------------------------------------------------------------------
| SCAN SSL HEALTH
|--------------------------------------------------------------------------
*/

export async function scanSslHealth() {
  console.log(
    "[SSL HEALTH] Checking certificates..."
  );

  const domains =
    await Domain.find({
      sslEnabled:
        true,

      sslProvider:
        "letsencrypt",
    })
      .select(
        [
          "_id",
          "server",
          "domain",
          "status",
          "sslStatus",
          "sslEnabled",
          "sslProvider",
          "sslSerialNumber",
          "sslExpiresAt",
        ].join(" ")
      )
      .sort({
        sslExpiresAt:
          1,
      })
      .lean();

  console.log(
    `[SSL HEALTH] Found: ${domains.length} managed certificates`
  );

  const boundedResults =
    await runWithConcurrency(
      domains,
      sslHealthConfig.concurrency,
      async (domain) => {
        console.log(
          `[SSL HEALTH] Checking ${domain.domain}`
        );

        return reconcileDomainSslHealth(
          domain
        );
      }
    );

  const results =
    boundedResults.map(
      (
        result,
        index
      ) => {
        const domain =
          domains[
            index
          ];

        if (
          result.success
        ) {
          const health =
            result.value;

          if (
            health.healthy
          ) {
            console.log(
              `[SSL HEALTH] HEALTHY ${domain.domain}`
            );
          } else {
            console.warn(
              `[SSL HEALTH] DRIFT ${domain.domain} | ${health.drift.join(", ")}`
            );
          }

          return {
            success:
              true,

            ...health,
          };
        }

        console.error(
          `[SSL HEALTH] FAILED ${domain.domain}: ${result.error?.message || "SSL health check failed."}`
        );

        return {
          domainId:
            domain._id,

          serverId:
            domain.server,

          domain:
            domain.domain,

          success:
            false,

          healthy:
            false,

          status:
            "check_failed",

          drift:
            [],

          error:
            result.error
              ?.message ||
            "SSL health check failed.",
        };
      }
    );

  const healthy =
    results.filter(
      (result) =>
        result.success &&
        result.healthy
    ).length;

  const drifted =
    results.filter(
      (result) =>
        result.success &&
        !result.healthy
    ).length;

  const failed =
    results.filter(
      (result) =>
        !result.success
    ).length;

  return {
    scanned:
      domains.length,

    healthy,

    drifted,

    failed,

    results,
  };
}

export {
  runWithConcurrency,
};