import dns from "node:dns/promises";
import net from "node:net";

/*
|--------------------------------------------------------------------------
| DNS ERROR CODES
|--------------------------------------------------------------------------
*/

const DNS_NOT_RESOLVED_CODES = new Set([
  "ENOTFOUND",
  "ENODATA",
  "ENOENT",
  "ENODOMAIN",
  "ENONAME",
]);

/*
|--------------------------------------------------------------------------
| NORMALIZE IP ADDRESS
|--------------------------------------------------------------------------
|
| Examples:
|
| ::ffff:127.0.0.1 -> 127.0.0.1
| 103.20.30.40      -> 103.20.30.40
|
*/

export function normalizeIpAddress(address) {
  if (typeof address !== "string") {
    return null;
  }

  const normalized = address.trim().toLowerCase();

  if (!normalized) {
    return null;
  }

  if (normalized.startsWith("::ffff:")) {
    const ipv4 = normalized.slice(7);

    if (net.isIP(ipv4) === 4) {
      return ipv4;
    }
  }

  return normalized;
}

/*
|--------------------------------------------------------------------------
| NORMALIZE ADDRESS LIST
|--------------------------------------------------------------------------
*/

export function normalizeAddressList(addresses = []) {
  if (!Array.isArray(addresses)) {
    return [];
  }

  return [
    ...new Set(
      addresses
        .map((address) => normalizeIpAddress(address))
        .filter(Boolean)
    ),
  ].sort();
}

/*
|--------------------------------------------------------------------------
| NORMALIZE DOMAIN
|--------------------------------------------------------------------------
*/

export function normalizeDomain(domain) {
  if (typeof domain !== "string") {
    return null;
  }

  const normalized = domain
    .trim()
    .toLowerCase()
    .replace(/\.$/, "");

  return normalized || null;
}

/*
|--------------------------------------------------------------------------
| DNS NOT RESOLVED ERROR
|--------------------------------------------------------------------------
*/

export function isDnsNotResolvedError(error) {
  return DNS_NOT_RESOLVED_CODES.has(error?.code);
}

/*
|--------------------------------------------------------------------------
| RESOLVE IPV4
|--------------------------------------------------------------------------
*/

async function resolveIpv4(domain) {
  try {
    return {
      addresses: await dns.resolve4(domain),
      error: null,
    };
  } catch (error) {
    if (isDnsNotResolvedError(error)) {
      return {
        addresses: [],
        error: null,
      };
    }

    return {
      addresses: [],
      error,
    };
  }
}

/*
|--------------------------------------------------------------------------
| RESOLVE IPV6
|--------------------------------------------------------------------------
*/

async function resolveIpv6(domain) {
  try {
    return {
      addresses: await dns.resolve6(domain),
      error: null,
    };
  } catch (error) {
    if (isDnsNotResolvedError(error)) {
      return {
        addresses: [],
        error: null,
      };
    }

    return {
      addresses: [],
      error,
    };
  }
}

/*
|--------------------------------------------------------------------------
| RESOLVE PUBLIC DNS
|--------------------------------------------------------------------------
|
| Performs A and AAAA lookups concurrently.
|
| This function does NOT:
|
| - Read MongoDB
| - Write MongoDB
| - Change Domain.status
| - Emit socket events
|
*/

export async function resolvePublicDns(domain) {
  const normalizedDomain = normalizeDomain(domain);

  if (!normalizedDomain) {
    throw new Error("A valid domain is required for DNS resolution.");
  }

  const [ipv4Result, ipv6Result] = await Promise.all([
    resolveIpv4(normalizedDomain),
    resolveIpv6(normalizedDomain),
  ]);

  const resolverErrors = [
    ipv4Result.error,
    ipv6Result.error,
  ].filter(Boolean);

  const ipv4 = normalizeAddressList(ipv4Result.addresses);
  const ipv6 = normalizeAddressList(ipv6Result.addresses);

  const addresses = normalizeAddressList([
    ...ipv4,
    ...ipv6,
  ]);

  /*
  |--------------------------------------------------------------------------
  | RESOLVER FAILURE
  |--------------------------------------------------------------------------
  |
  | If one lookup succeeded or returned a normal "not resolved" response,
  | but another resolver operation failed unexpectedly, preserve the error.
  |
  | The service layer decides whether this becomes `check_failed`.
  |
  */

  if (resolverErrors.length > 0) {
    const error = new Error(
      resolverErrors
        .map((item) => item.message)
        .filter(Boolean)
        .join(" | ") || "Public DNS lookup failed."
    );

    error.code =
      resolverErrors[0]?.code ||
      "DNS_LOOKUP_FAILED";

    error.dnsResult = {
      domain: normalizedDomain,
      ipv4,
      ipv6,
      addresses,
    };

    throw error;
  }

  return {
    domain: normalizedDomain,
    ipv4,
    ipv6,
    addresses,
    resolved: addresses.length > 0,
  };
}

/*
|--------------------------------------------------------------------------
| CHECK EXPECTED DNS TARGET
|--------------------------------------------------------------------------
*/

export function dnsMatchesExpectedTarget(
  resolvedAddresses,
  expectedTarget
) {
  const normalizedExpectedTarget =
    normalizeIpAddress(expectedTarget);

  if (!normalizedExpectedTarget) {
    return false;
  }

  const normalizedAddresses =
    normalizeAddressList(resolvedAddresses);

  return normalizedAddresses.includes(
    normalizedExpectedTarget
  );
}

/*
|--------------------------------------------------------------------------
| BUILD DNS CHECK RESULT
|--------------------------------------------------------------------------
|
| Converts a successful resolver result into a DNS state.
|
*/

export function buildDnsCheckResult({
  resolvedAddresses,
  expectedTarget,
}) {
  const addresses = normalizeAddressList(
    resolvedAddresses
  );

  const normalizedExpectedTarget =
    normalizeIpAddress(expectedTarget);

  if (addresses.length === 0) {
    return {
      status: "not_resolved",
      verified: false,
      expectedTarget: normalizedExpectedTarget,
      resolvedAddresses: [],
      error: null,
    };
  }

  const matches = dnsMatchesExpectedTarget(
    addresses,
    normalizedExpectedTarget
  );

  if (!matches) {
    return {
      status: "incorrect_target",
      verified: false,
      expectedTarget: normalizedExpectedTarget,
      resolvedAddresses: addresses,
      error: null,
    };
  }

  return {
    status: "correct",
    verified: true,
    expectedTarget: normalizedExpectedTarget,
    resolvedAddresses: addresses,
    error: null,
  };
}