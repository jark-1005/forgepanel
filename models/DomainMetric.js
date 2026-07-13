import mongoose from "mongoose";

const domainMetricSchema = new mongoose.Schema(
  {
    /*
    |--------------------------------------------------------------------------
    | RESOURCE REFERENCES
    |--------------------------------------------------------------------------
    |
    | Aggregated traffic metrics belong to a Domain and Server.
    |
    | `domainName` preserves the human-readable domain identity and allows
    | metric inspection even when the original Domain document is removed.
    |
    */

    server: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Server",
      required: true,
      index: true,
    },

    domain: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Domain",
      required: true,
      index: true,
    },

    domainName: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    /*
    |--------------------------------------------------------------------------
    | METRIC BUCKET
    |--------------------------------------------------------------------------
    |
    | Traffic is aggregated into fixed time buckets.
    |
    | Examples:
    |
    | interval = minute
    | bucket   = 2026-07-05T15:42:00.000Z
    |
    | interval = hour
    | bucket   = 2026-07-05T15:00:00.000Z
    |
    | interval = day
    | bucket   = 2026-07-05T00:00:00.000Z
    |
    */

    bucket: {
      type: Date,
      required: true,
      index: true,
    },

    interval: {
      type: String,
      enum: [
        "minute",
        "hour",
        "day",
      ],
      required: true,
      default: "minute",
      index: true,
    },

    /*
    |--------------------------------------------------------------------------
    | REQUEST TOTALS
    |--------------------------------------------------------------------------
    */

    requests: {
      type: Number,
      default: 0,
      min: 0,
    },

    bandwidthBytes: {
      type: Number,
      default: 0,
      min: 0,
    },

    /*
    |--------------------------------------------------------------------------
    | HTTP STATUS DISTRIBUTION
    |--------------------------------------------------------------------------
    |
    | Status codes are grouped by HTTP status class.
    |
    */

    statusCodes: {
      "2xx": {
        type: Number,
        default: 0,
        min: 0,
      },

      "3xx": {
        type: Number,
        default: 0,
        min: 0,
      },

      "4xx": {
        type: Number,
        default: 0,
        min: 0,
      },

      "5xx": {
        type: Number,
        default: 0,
        min: 0,
      },
    },

    /*
    |--------------------------------------------------------------------------
    | HTTP METHOD DISTRIBUTION
    |--------------------------------------------------------------------------
    */

    methods: {
      GET: {
        type: Number,
        default: 0,
        min: 0,
      },

      POST: {
        type: Number,
        default: 0,
        min: 0,
      },

      PUT: {
        type: Number,
        default: 0,
        min: 0,
      },

      PATCH: {
        type: Number,
        default: 0,
        min: 0,
      },

      DELETE: {
        type: Number,
        default: 0,
        min: 0,
      },

      HEAD: {
        type: Number,
        default: 0,
        min: 0,
      },

      OPTIONS: {
        type: Number,
        default: 0,
        min: 0,
      },

      OTHER: {
        type: Number,
        default: 0,
        min: 0,
      },
    },

    /*
    |--------------------------------------------------------------------------
    | RESPONSE TIME AGGREGATION
    |--------------------------------------------------------------------------
    |
    | Nginx `$request_time` is converted to milliseconds by the log parser.
    |
    | `totalMs` allows the service layer to calculate a weighted average
    | across multiple metric buckets.
    |
    | `averageMs` stores the average response time for this bucket.
    |
    | `maxMs` stores the slowest observed request in this bucket.
    |
    */

    responseTime: {
      totalMs: {
        type: Number,
        default: 0,
        min: 0,
      },

      averageMs: {
        type: Number,
        default: 0,
        min: 0,
      },

      maxMs: {
        type: Number,
        default: 0,
        min: 0,
      },
    },

    /*
    |--------------------------------------------------------------------------
    | PATH AGGREGATION
    |--------------------------------------------------------------------------
    |
    | Stores aggregated path statistics for this metric bucket.
    |
    | Raw requests are NOT persisted.
    |
    | Example:
    |
    | {
    |   path: "/api/users",
    |   requests: 8241,
    |   responseTimeTotalMs: 346122,
    |   responseTimeMaxMs: 932
    | }
    |
    | `responseTimeTotalMs` allows accurate average response-time calculation
    | when path metrics are combined across multiple buckets.
    |
    */

    paths: {
      type: [
        {
          path: {
            type: String,
            required: true,
            trim: true,
          },

          requests: {
            type: Number,
            default: 0,
            min: 0,
          },

          bandwidthBytes: {
            type: Number,
            default: 0,
            min: 0,
          },

          responseTimeTotalMs: {
            type: Number,
            default: 0,
            min: 0,
          },

          responseTimeMaxMs: {
            type: Number,
            default: 0,
            min: 0,
          },

          statusCodes: {
            "2xx": {
              type: Number,
              default: 0,
              min: 0,
            },

            "3xx": {
              type: Number,
              default: 0,
              min: 0,
            },

            "4xx": {
              type: Number,
              default: 0,
              min: 0,
            },

            "5xx": {
              type: Number,
              default: 0,
              min: 0,
            },
          },
        },
      ],
      default: [],
    },

    /*
    |--------------------------------------------------------------------------
    | TRAFFIC OBSERVATION STATE
    |--------------------------------------------------------------------------
    |
    | First and last observed request timestamps inside this metric bucket.
    |
    */

    firstTrafficAt: {
      type: Date,
      default: null,
    },

    lastTrafficAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

/*
|--------------------------------------------------------------------------
| UNIQUE DOMAIN METRIC BUCKET
|--------------------------------------------------------------------------
|
| A Domain may have only one metric document for a specific interval and
| bucket.
|
| This index is required for atomic aggregation through upsert operations.
|
*/

domainMetricSchema.index(
  {
    server: 1,
    domain: 1,
    interval: 1,
    bucket: 1,
  },
  {
    unique: true,
  }
);

/*
|--------------------------------------------------------------------------
| DOMAIN METRIC RANGE QUERY INDEX
|--------------------------------------------------------------------------
|
| Used by:
|
| GET /api/domains/domain/:domainId/metrics
| GET /api/domains/domain/:domainId/metrics/timeline
|
*/

domainMetricSchema.index({
  domain: 1,
  interval: 1,
  bucket: -1,
});

/*
|--------------------------------------------------------------------------
| SERVER METRIC RANGE QUERY INDEX
|--------------------------------------------------------------------------
|
| Supports future server-level traffic analytics.
|
*/

domainMetricSchema.index({
  server: 1,
  interval: 1,
  bucket: -1,
});

/*
|--------------------------------------------------------------------------
| DOMAIN TRAFFIC ACTIVITY INDEX
|--------------------------------------------------------------------------
|
| Supports efficient lookup of the most recent observed domain traffic.
|
*/

domainMetricSchema.index({
  domain: 1,
  lastTrafficAt: -1,
});

/*
|--------------------------------------------------------------------------
| METRIC RETENTION INDEX
|--------------------------------------------------------------------------
|
| `bucket` is intentionally indexed independently.
|
| The metrics worker/service may use this index for retention cleanup.
|
| A MongoDB TTL index is NOT used because retention may differ by interval.
|
*/

domainMetricSchema.index({
  bucket: 1,
});

export default mongoose.model(
  "DomainMetric",
  domainMetricSchema
);