import Domain from "../../../models/Domain.js";

import Server from "../../../models/Server.js";

import {
  renewDomainSsl,
} from "./ssl.service.js";

import sslRenewalConfig from "../config/ssl-renewal.config.js";

const DAY_MS =
  24 * 60 * 60 * 1000;

/*
|--------------------------------------------------------------------------
| CALCULATE DAYS REMAINING
|--------------------------------------------------------------------------
*/

function calculateDaysRemaining(
  expiresAt
) {
  if (!expiresAt) {
    return null;
  }

  const expiryTime =
    new Date(
      expiresAt
    ).getTime();

  if (
    Number.isNaN(
      expiryTime
    )
  ) {
    return null;
  }

  return Math.ceil(
    (
      expiryTime -
      Date.now()
    ) /
      DAY_MS
  );
}

/*
|--------------------------------------------------------------------------
| CHECK RENEWAL ELIGIBILITY
|--------------------------------------------------------------------------
*/

function isRenewalEligible(
  domain
) {
  if (
    !domain.sslEnabled ||
    domain.sslProvider !==
      "letsencrypt" ||
    !domain.sslExpiresAt
  ) {
    return false;
  }

  const daysRemaining =
    calculateDaysRemaining(
      domain.sslExpiresAt
    );

  if (
    daysRemaining === null
  ) {
    return false;
  }

  return (
    daysRemaining <=
    sslRenewalConfig.renewBeforeDays
  );
}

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
| RESOLVE SERVER OWNER
|--------------------------------------------------------------------------
|
| Background SSL renewal has no authenticated HTTP request.
|
| The existing SSL service requires the owning userId because it performs
| server ownership validation.
|
| We resolve the server owner from the trusted Server document and continue
| through the existing renewDomainSsl() lifecycle.
|
| We DO NOT bypass:
|
| - ownership validation
| - DNS validation
| - SSL domain lock
| - Certbot checks
| - Nginx checks
| - certificate metadata persistence
| - SSL socket events
|
*/

async function resolveServerOwnerId(
  serverId
) {
  const server =
    await Server.findOne({
      _id:
        serverId,

      isDeleted:
        false,
    })
      .select(
        "_id createdBy"
      )
      .lean();

  if (!server) {
    throw new Error(
      "SSL renewal server was not found."
    );
  }

  if (!server.createdBy) {
    throw new Error(
      "SSL renewal server owner could not be resolved."
    );
  }

  return server.createdBy;
}

/*
|--------------------------------------------------------------------------
| SCAN AND RENEW CERTIFICATES
|--------------------------------------------------------------------------
*/

export async function scanAndRenewCertificates() {
  console.log(
    "[SSL RENEWAL] Checking certificates..."
  );

  const domains =
    await Domain.find({
      sslEnabled:
        true,

      sslProvider:
        "letsencrypt",

      sslExpiresAt: {
        $ne:
          null,
      },
    })
      .select(
        "_id server domain sslEnabled sslProvider sslExpiresAt"
      )
      .sort({
        sslExpiresAt:
          1,
      })
      .lean();

  const eligibleDomains =
    domains.filter(
      isRenewalEligible
    );

  console.log(
    `[SSL RENEWAL] Found: ${domains.length} certificates`
  );

  console.log(
    `[SSL RENEWAL] Eligible: ${eligibleDomains.length}`
  );

  const boundedResults =
    await runWithConcurrency(
      eligibleDomains,
      sslRenewalConfig.concurrency,
      async (domain) => {
        const daysRemaining =
          calculateDaysRemaining(
            domain.sslExpiresAt
          );

        console.log(
          `[SSL RENEWAL] Renewing ${domain.domain} (${daysRemaining} days remaining)`
        );

        const userId =
          await resolveServerOwnerId(
            domain.server
          );

       return renewDomainSsl(
  domain._id,
  userId,
  {
    force:
      true,

    trigger:
      "auto",

    auditUserId:
      null,
  }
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
          eligibleDomains[
            index
          ];

        if (
          result.success
        ) {
          console.log(
            `[SSL RENEWAL] SUCCESS ${domain.domain}`
          );

          return {
            domainId:
              domain._id,

            domain:
              domain.domain,

            success:
              true,

            result:
              result.value,
          };
        }

        console.error(
          `[SSL RENEWAL] FAILED ${domain.domain}: ${result.error?.message || "SSL renewal failed."}`
        );

        return {
          domainId:
            domain._id,

          domain:
            domain.domain,

          success:
            false,

          error:
            result.error
              ?.message ||
            "SSL renewal failed.",

          code:
            result.error
              ?.code ||
            "SSL_AUTO_RENEW_FAILED",
        };
      }
    );

  return {
    scanned:
      domains.length,

    eligible:
      eligibleDomains.length,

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

    results,
  };
}

export {
  calculateDaysRemaining,
  isRenewalEligible,
  runWithConcurrency,
  resolveServerOwnerId,
};