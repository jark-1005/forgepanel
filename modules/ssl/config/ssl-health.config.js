const sslHealthConfig =
  Object.freeze({
    enabled:
      process.env
        .SSL_HEALTH_CHECK_ENABLED !==
      "false",

    /*
    |--------------------------------------------------------------------------
    | SCAN INTERVAL
    |--------------------------------------------------------------------------
    |
    | Default: every 6 hours
    |
    */

    scanIntervalMs:
      Number(
        process.env
          .SSL_HEALTH_SCAN_INTERVAL_MS ||
          6 *
            60 *
            60 *
            1000
      ),

    /*
    |--------------------------------------------------------------------------
    | CONCURRENCY
    |--------------------------------------------------------------------------
    */

    concurrency:
      Number(
        process.env
          .SSL_HEALTH_CONCURRENCY ||
          5
      ),

    /*
    |--------------------------------------------------------------------------
    | STARTUP DELAY
    |--------------------------------------------------------------------------
    */

    startupDelayMs:
      Number(
        process.env
          .SSL_HEALTH_STARTUP_DELAY_MS ||
          20 *
            1000
      ),
  });

export default sslHealthConfig;