import net from "node:net";

/*
|--------------------------------------------------------------------------
| SSL HELPER ERROR
|--------------------------------------------------------------------------
*/

export class SslHelperError extends Error {
  constructor(
    message,
    code = "SSL_HELPER_ERROR"
  ) {
    super(message);

    this.name = "SslHelperError";
    this.code = code;
  }
}

/*
|--------------------------------------------------------------------------
| NORMALIZE DOMAIN
|--------------------------------------------------------------------------
*/

export function normalizeSslDomain(
  value
) {
  if (
    typeof value !== "string"
  ) {
    return null;
  }

  const domain = value
    .trim()
    .toLowerCase()
    .replace(/\.$/, "");

  return domain || null;
}

/*
|--------------------------------------------------------------------------
| VALIDATE DOMAIN
|--------------------------------------------------------------------------
|
| Only persisted, normalized DNS hostnames may enter Certbot commands.
|
| Wildcards are intentionally rejected.
|
*/

export function isValidSslDomain(
  value
) {
  const domain =
    normalizeSslDomain(value);

  if (!domain) {
    return false;
  }

  if (
    domain.length > 253 ||
    domain.includes("*")
  ) {
    return false;
  }

  if (
    net.isIP(domain) !== 0
  ) {
    return false;
  }

  const labels =
    domain.split(".");

  if (labels.length < 2) {
    return false;
  }

  return labels.every(
    (label) => {
      if (
        label.length < 1 ||
        label.length > 63
      ) {
        return false;
      }

      return /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(
        label
      );
    }
  );
}

/*
|--------------------------------------------------------------------------
| REQUIRE VALID DOMAIN
|--------------------------------------------------------------------------
*/

export function requireValidSslDomain(
  value
) {
  const domain =
    normalizeSslDomain(value);

  if (
    !isValidSslDomain(domain)
  ) {
    throw new SslHelperError(
      "Domain is not valid for SSL issuance.",
      "INVALID_SSL_DOMAIN"
    );
  }

  return domain;
}

/*
|--------------------------------------------------------------------------
| SHELL QUOTE
|--------------------------------------------------------------------------
|
| POSIX single-quote escaping.
|
| abc'def
|
| becomes:
|
| 'abc'"'"'def'
|
*/

export function shellQuote(
  value
) {
  const stringValue =
    String(value);

  return `'${stringValue.replace(
    /'/g,
    `'\"'\"'`
  )}'`;
}

/*
|--------------------------------------------------------------------------
| NORMALIZE EMAIL
|--------------------------------------------------------------------------
*/

export function normalizeAcmeEmail(
  value
) {
  if (
    typeof value !== "string"
  ) {
    return null;
  }

  const email = value
    .trim()
    .toLowerCase();

  return email || null;
}

/*
|--------------------------------------------------------------------------
| VALIDATE EMAIL
|--------------------------------------------------------------------------
*/

export function isValidAcmeEmail(
  value
) {
  const email =
    normalizeAcmeEmail(value);

  if (!email) {
    return false;
  }

  if (
    email.length > 254
  ) {
    return false;
  }

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    email
  );
}

/*
|--------------------------------------------------------------------------
| REQUIRE ACME EMAIL
|--------------------------------------------------------------------------
*/

export function requireValidAcmeEmail(
  value
) {
  const email =
    normalizeAcmeEmail(value);

  if (
    !isValidAcmeEmail(email)
  ) {
    throw new SslHelperError(
      "A valid ACME email address is required.",
      "INVALID_ACME_EMAIL"
    );
  }

  return email;
}

/*
|--------------------------------------------------------------------------
| CERTIFICATE PATHS
|--------------------------------------------------------------------------
*/

export function buildCertificatePaths(
  domain
) {
  const normalizedDomain =
    requireValidSslDomain(
      domain
    );

  const basePath =
    `/etc/letsencrypt/live/${normalizedDomain}`;

  return {
    certificatePath:
      `${basePath}/cert.pem`,

    certificateChainPath:
      `${basePath}/chain.pem`,

    privateKeyPath:
      `${basePath}/privkey.pem`,

    fullChainPath:
      `${basePath}/fullchain.pem`,
  };
}

/*
|--------------------------------------------------------------------------
| BUILD CERTBOT ISSUE COMMAND
|--------------------------------------------------------------------------
|
| Uses the Nginx plugin.
|
| Certbot obtains the certificate and updates the Nginx server block.
|
*/

export function buildCertbotIssueCommand({
  domain,
  email,
}) {
  const normalizedDomain =
    requireValidSslDomain(
      domain
    );

  const normalizedEmail =
    requireValidAcmeEmail(
      email
    );

  return [
    "sudo",
    "certbot",
    "--nginx",
    "--non-interactive",
    "--agree-tos",
    "--no-eff-email",
    "--redirect",
    "--keep-until-expiring",
    "--email",
    shellQuote(
      normalizedEmail
    ),
    "-d",
    shellQuote(
      normalizedDomain
    ),
  ].join(" ");
}

/*
|--------------------------------------------------------------------------
| BUILD CERTBOT RENEW COMMAND
|--------------------------------------------------------------------------
|
| certonly --nginx requests renewal for one certificate lineage.
|
*/

export function buildCertbotRenewCommand({
  domain,
}) {
  const normalizedDomain =
    requireValidSslDomain(
      domain
    );

  return [
    "sudo",
    "certbot",
    "certonly",
    "--nginx",
    "--non-interactive",
    "--keep-until-expiring",
    "--cert-name",
    shellQuote(
      normalizedDomain
    ),
    "-d",
    shellQuote(
      normalizedDomain
    ),
  ].join(" ");
}

/*
|--------------------------------------------------------------------------
| BUILD CERTBOT REVOKE COMMAND
|--------------------------------------------------------------------------
*/

export function buildCertbotRevokeCommand({
  domain,
}) {
  const paths =
    buildCertificatePaths(
      domain
    );

  return [
    "sudo",
    "certbot",
    "revoke",
    "--non-interactive",
    "--cert-path",
    shellQuote(
      paths.certificatePath
    ),
  ].join(" ");
}

/*
|--------------------------------------------------------------------------
| BUILD CERTBOT DELETE COMMAND
|--------------------------------------------------------------------------
*/

export function buildCertbotDeleteCommand({
  domain,
}) {
  const normalizedDomain =
    requireValidSslDomain(
      domain
    );

  return [
    "sudo",
    "certbot",
    "delete",
    "--non-interactive",
    "--cert-name",
    shellQuote(
      normalizedDomain
    ),
  ].join(" ");
}

/*
|--------------------------------------------------------------------------
| BUILD CERTIFICATE METADATA COMMAND
|--------------------------------------------------------------------------
|
| Output is deliberately line-based so the service can parse it safely.
|
*/

export function buildCertificateMetadataCommand({
  domain,
}) {
  const paths =
    buildCertificatePaths(
      domain
    );

  const certPath =
    shellQuote(
      paths.certificatePath
    );

  return [
    "sudo",
    "openssl",
    "x509",
    "-in",
    certPath,
    "-noout",
    "-issuer",
    "-serial",
    "-startdate",
    "-enddate",
  ].join(" ");
}

/*
|--------------------------------------------------------------------------
| PARSE OPENSSL KEY VALUE
|--------------------------------------------------------------------------
*/

function parseOpenSslValue(
  line,
  prefix
) {
  if (
    typeof line !== "string"
  ) {
    return null;
  }

  if (
    !line
      .toLowerCase()
      .startsWith(
        prefix.toLowerCase()
      )
  ) {
    return null;
  }

  return line
    .slice(prefix.length)
    .trim() || null;
}

/*
|--------------------------------------------------------------------------
| PARSE CERTIFICATE METADATA
|--------------------------------------------------------------------------
|
| Expected OpenSSL output:
|
| issuer=...
| serial=...
| notBefore=...
| notAfter=...
|
*/

export function parseCertificateMetadata(
  output
) {
  if (
    typeof output !== "string"
  ) {
    throw new SslHelperError(
      "Certificate metadata output is invalid.",
      "INVALID_CERTIFICATE_METADATA"
    );
  }

  const lines = output
    .split(/\r?\n/)
    .map(
      (line) =>
        line.trim()
    )
    .filter(Boolean);

  let issuer = null;
  let serialNumber = null;
  let issuedAt = null;
  let expiresAt = null;

  for (
    const line of lines
  ) {
    issuer ??=
      parseOpenSslValue(
        line,
        "issuer="
      );

    serialNumber ??=
      parseOpenSslValue(
        line,
        "serial="
      );

    const notBefore =
      parseOpenSslValue(
        line,
        "notBefore="
      );

    const notAfter =
      parseOpenSslValue(
        line,
        "notAfter="
      );

    if (
      notBefore &&
      !issuedAt
    ) {
      const parsed =
        new Date(
          notBefore
        );

      if (
        !Number.isNaN(
          parsed.getTime()
        )
      ) {
        issuedAt =
          parsed;
      }
    }

    if (
      notAfter &&
      !expiresAt
    ) {
      const parsed =
        new Date(
          notAfter
        );

      if (
        !Number.isNaN(
          parsed.getTime()
        )
      ) {
        expiresAt =
          parsed;
      }
    }
  }

  if (
    !expiresAt
  ) {
    throw new SslHelperError(
      "Certificate expiry could not be parsed.",
      "CERTIFICATE_EXPIRY_NOT_FOUND"
    );
  }

  return {
    issuer,
    serialNumber,
    issuedAt,
    expiresAt,
  };
}

/*
|--------------------------------------------------------------------------
| CERTIFICATE EXPIRY STATE
|--------------------------------------------------------------------------
*/

export function getCertificateExpiryState(
  expiresAt,
  now = new Date()
) {
  const expiry =
    expiresAt instanceof Date
      ? expiresAt
      : new Date(
          expiresAt
        );

  const current =
    now instanceof Date
      ? now
      : new Date(now);

  if (
    Number.isNaN(
      expiry.getTime()
    ) ||
    Number.isNaN(
      current.getTime()
    )
  ) {
    throw new SslHelperError(
      "Certificate expiry date is invalid.",
      "INVALID_CERTIFICATE_EXPIRY"
    );
  }

  const millisecondsRemaining =
    expiry.getTime() -
    current.getTime();

  const daysRemaining =
    Math.ceil(
      millisecondsRemaining /
        (
          1000 *
          60 *
          60 *
          24
        )
    );

  return {
    expired:
      millisecondsRemaining <= 0,

    daysRemaining,

    expiresAt:
      expiry,
  };
}

/*
|--------------------------------------------------------------------------
| SHOULD RENEW CERTIFICATE
|--------------------------------------------------------------------------
*/

export function shouldRenewCertificate(
  expiresAt,
  thresholdDays = 30,
  now = new Date()
) {
  const state =
    getCertificateExpiryState(
      expiresAt,
      now
    );

  return (
    state.expired ||
    state.daysRemaining <=
      thresholdDays
  );
}

/*
|--------------------------------------------------------------------------
| BUILD SSL RESULT
|--------------------------------------------------------------------------
*/

export function buildActiveSslResult({
  domain,
  metadata,
  renewed = false,
  checkedAt = new Date(),
}) {
  const paths =
    buildCertificatePaths(
      domain
    );

  return {
    sslStatus:
      "active",

    sslEnabled:
      true,

    sslProvider:
      "letsencrypt",

    sslIssuer:
      metadata.issuer ??
      null,

    sslCertificatePath:
      paths.certificatePath,

    sslCertificateChainPath:
      paths.certificateChainPath,

    sslPrivateKeyPath:
      paths.privateKeyPath,

    sslFullChainPath:
      paths.fullChainPath,

    sslSerialNumber:
      metadata.serialNumber ??
      null,

    sslIssuedAt:
      metadata.issuedAt ??
      null,

    sslExpiresAt:
      metadata.expiresAt,

    sslRenewedAt:
      renewed
        ? checkedAt
        : null,

    sslLastCheckedAt:
      checkedAt,

    sslLastError:
      null,
  };
}