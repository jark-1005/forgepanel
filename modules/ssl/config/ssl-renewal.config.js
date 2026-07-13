const sslRenewalConfig = Object.freeze({
  enabled:
    process.env.SSL_AUTO_RENEW_ENABLED !==
    "false",

  scanIntervalMs: Number(
    process.env
      .SSL_RENEWAL_SCAN_INTERVAL_MS ||
      12 * 60 * 60 * 1000
  ),

  renewBeforeDays: Number(
    process.env
      .SSL_RENEWAL_BEFORE_DAYS ||
      30
  ),

  concurrency: Number(
    process.env
      .SSL_RENEWAL_CONCURRENCY ||
      3
  ),

  startupDelayMs: Number(
    process.env
      .SSL_RENEWAL_STARTUP_DELAY_MS ||
      10 * 1000
  ),
});

export default sslRenewalConfig;