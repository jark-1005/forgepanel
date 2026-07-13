import {
  DOMAIN_METRIC_BUCKET_MS,
  DOMAIN_METRIC_DEFAULT_INTERVAL,
  DOMAIN_METRIC_DEFAULT_RANGE_MS,
  DOMAIN_METRIC_MAX_PATH_LENGTH,
  DOMAIN_METRIC_MAX_PATHS_PER_BUCKET,
  DOMAIN_METRIC_DEFAULT_TOP_PATHS_LIMIT,
  DOMAIN_METRIC_METHODS,
  DOMAIN_METRIC_METHOD_VALUES,
  DOMAIN_METRIC_ZERO_METHODS,
  DOMAIN_METRIC_ZERO_RESPONSE_TIME,
  DOMAIN_METRIC_ZERO_STATUS_CODES,
} from "../constants/domain-metrics.constants.js";

import {
  findDomainMetricBucket,
  findDomainMetricsByRange,
  findLatestDomainTraffic,
  replaceDomainMetricPaths,
  updateDomainMetricAverage,
  upsertDomainMetricBucket,
} from "../repositories/domain-metrics.repository.js";

/*
|--------------------------------------------------------------------------
| CLONE ZERO METRIC OBJECTS
|--------------------------------------------------------------------------
|
| Constants are frozen templates and MUST NEVER be mutated directly.
|
*/

const createZeroStatusCodes = () => ({
  ...DOMAIN_METRIC_ZERO_STATUS_CODES,
});

const createZeroMethods = () => ({
  ...DOMAIN_METRIC_ZERO_METHODS,
});

const createZeroResponseTime = () => ({
  ...DOMAIN_METRIC_ZERO_RESPONSE_TIME,
});

/*
|--------------------------------------------------------------------------
| NUMBER NORMALIZATION
|--------------------------------------------------------------------------
*/

const normalizeNonNegativeNumber = (
  value
) => {
  const number = Number(value);

  if (
    !Number.isFinite(number) ||
    number < 0
  ) {
    return 0;
  }

  return number;
};

const normalizeNonNegativeInteger = (
  value
) => {
  return Math.floor(
    normalizeNonNegativeNumber(value)
  );
};

/*
|--------------------------------------------------------------------------
| METRIC BUCKET CALCULATION
|--------------------------------------------------------------------------
|
| Creates deterministic UTC metric bucket boundaries.
|
*/

export const getDomainMetricBucket = (
  timestamp,
  interval = DOMAIN_METRIC_DEFAULT_INTERVAL
) => {
  const date =
    timestamp instanceof Date
      ? timestamp
      : new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    throw new Error(
      "Invalid domain metric timestamp"
    );
  }

  const bucketMs =
    DOMAIN_METRIC_BUCKET_MS[interval];

  if (!bucketMs) {
    throw new Error(
      `Unsupported domain metric interval: ${interval}`
    );
  }

  return new Date(
    Math.floor(date.getTime() / bucketMs) *
      bucketMs
  );
};

/*
|--------------------------------------------------------------------------
| HTTP STATUS GROUP
|--------------------------------------------------------------------------
*/

export const getDomainMetricStatusGroup = (
  status
) => {
  const code = Number.parseInt(status, 10);

  if (
    !Number.isInteger(code) ||
    code < 200 ||
    code >= 600
  ) {
    return null;
  }

  if (code < 300) {
    return "2xx";
  }

  if (code < 400) {
    return "3xx";
  }

  if (code < 500) {
    return "4xx";
  }

  return "5xx";
};

/*
|--------------------------------------------------------------------------
| HTTP METHOD NORMALIZATION
|--------------------------------------------------------------------------
*/

export const normalizeDomainMetricMethod = (
  method
) => {
  const normalized =
    typeof method === "string"
      ? method.trim().toUpperCase()
      : "";

  if (
    DOMAIN_METRIC_METHOD_VALUES.includes(
      normalized
    )
  ) {
    return normalized;
  }

  return DOMAIN_METRIC_METHODS.OTHER;
};

/*
|--------------------------------------------------------------------------
| PATH NORMALIZATION
|--------------------------------------------------------------------------
|
| Query strings are removed to prevent path-cardinality explosion.
|
| Examples:
|
| /api/users?page=1 -> /api/users
| /api/users?page=2 -> /api/users
|
*/

export const normalizeDomainMetricPath = (
  path
) => {
  if (typeof path !== "string") {
    return "/";
  }

  let normalized = path.trim();

  if (!normalized) {
    return "/";
  }

  const queryIndex =
    normalized.indexOf("?");

  if (queryIndex >= 0) {
    normalized = normalized.slice(
      0,
      queryIndex
    );
  }

  const fragmentIndex =
    normalized.indexOf("#");

  if (fragmentIndex >= 0) {
    normalized = normalized.slice(
      0,
      fragmentIndex
    );
  }

  if (!normalized.startsWith("/")) {
    normalized = `/${normalized}`;
  }

  if (
    normalized.length >
    DOMAIN_METRIC_MAX_PATH_LENGTH
  ) {
    normalized = normalized.slice(
      0,
      DOMAIN_METRIC_MAX_PATH_LENGTH
    );
  }

  return normalized || "/";
};

/*
|--------------------------------------------------------------------------
| CREATE AGGREGATION BUCKET
|--------------------------------------------------------------------------
*/

const createAggregationBucket = ({
  serverId,
  domainId,
  domainName,
  bucket,
  interval,
}) => ({
  serverId,
  domainId,
  domainName,
  bucket,
  interval,

  requests: 0,
  bandwidthBytes: 0,

  statusCodes:
    createZeroStatusCodes(),

  methods:
    createZeroMethods(),

  responseTime:
    createZeroResponseTime(),

  paths: new Map(),

  firstTrafficAt: null,
  lastTrafficAt: null,
});

/*
|--------------------------------------------------------------------------
| CREATE PATH AGGREGATION
|--------------------------------------------------------------------------
*/

const createPathAggregation = (
  path
) => ({
  path,

  requests: 0,
  bandwidthBytes: 0,

  responseTimeTotalMs: 0,
  responseTimeMaxMs: 0,

  statusCodes:
    createZeroStatusCodes(),
});

/*
|--------------------------------------------------------------------------
| AGGREGATION KEY
|--------------------------------------------------------------------------
*/

const createAggregationKey = ({
  serverId,
  domainId,
  interval,
  bucket,
}) => {
  return [
    String(serverId),
    String(domainId),
    interval,
    bucket.toISOString(),
  ].join(":");
};

/*
|--------------------------------------------------------------------------
| AGGREGATE DOMAIN TRAFFIC ENTRIES
|--------------------------------------------------------------------------
|
| Input entries are parsed Nginx metric log records.
|
| Expected entry:
|
| {
|   serverId,
|   domainId,
|   domainName,
|   timestamp,
|   method,
|   path,
|   status,
|   bandwidthBytes,
|   responseTimeMs
| }
|
*/

export const aggregateDomainMetricEntries = (
  entries,
  interval = DOMAIN_METRIC_DEFAULT_INTERVAL
) => {
  if (!Array.isArray(entries)) {
    throw new Error(
      "Domain metric entries must be an array"
    );
  }

  const buckets = new Map();

  for (const entry of entries) {
    if (
      !entry?.serverId ||
      !entry?.domainId ||
      !entry?.domainName
    ) {
      continue;
    }

    const trafficAt = new Date(
      entry.timestamp
    );

    if (
      Number.isNaN(
        trafficAt.getTime()
      )
    ) {
      continue;
    }

    const statusGroup =
      getDomainMetricStatusGroup(
        entry.status
      );

    const method =
      normalizeDomainMetricMethod(
        entry.method
      );

    const path =
      normalizeDomainMetricPath(
        entry.path
      );

    const bandwidthBytes =
      normalizeNonNegativeInteger(
        entry.bandwidthBytes
      );

    const responseTimeMs =
      normalizeNonNegativeNumber(
        entry.responseTimeMs
      );

    const bucket =
      getDomainMetricBucket(
        trafficAt,
        interval
      );

    const key =
      createAggregationKey({
        serverId: entry.serverId,
        domainId: entry.domainId,
        interval,
        bucket,
      });

    let aggregation =
      buckets.get(key);

    if (!aggregation) {
      aggregation =
        createAggregationBucket({
          serverId: entry.serverId,
          domainId: entry.domainId,
          domainName:
            String(
              entry.domainName
            )
              .trim()
              .toLowerCase(),
          bucket,
          interval,
        });

      buckets.set(
        key,
        aggregation
      );
    }

    aggregation.requests += 1;

    aggregation.bandwidthBytes +=
      bandwidthBytes;

    if (statusGroup) {
      aggregation.statusCodes[
        statusGroup
      ] += 1;
    }

    aggregation.methods[
      method
    ] += 1;

    aggregation.responseTime.totalMs +=
      responseTimeMs;

    aggregation.responseTime.maxMs =
      Math.max(
        aggregation.responseTime.maxMs,
        responseTimeMs
      );

    if (
      !aggregation.firstTrafficAt ||
      trafficAt <
        aggregation.firstTrafficAt
    ) {
      aggregation.firstTrafficAt =
        trafficAt;
    }

    if (
      !aggregation.lastTrafficAt ||
      trafficAt >
        aggregation.lastTrafficAt
    ) {
      aggregation.lastTrafficAt =
        trafficAt;
    }

    let pathAggregation =
      aggregation.paths.get(path);

    if (!pathAggregation) {
      pathAggregation =
        createPathAggregation(path);

      aggregation.paths.set(
        path,
        pathAggregation
      );
    }

    pathAggregation.requests += 1;

    pathAggregation.bandwidthBytes +=
      bandwidthBytes;

    pathAggregation.responseTimeTotalMs +=
      responseTimeMs;

    pathAggregation.responseTimeMaxMs =
      Math.max(
        pathAggregation.responseTimeMaxMs,
        responseTimeMs
      );

    if (statusGroup) {
      pathAggregation.statusCodes[
        statusGroup
      ] += 1;
    }
  }

  return Array.from(
    buckets.values()
  );
};

/*
|--------------------------------------------------------------------------
| NORMALIZE PATH ARRAY
|--------------------------------------------------------------------------
*/

const normalizePathArray = (
  paths
) => {
  return paths
    .sort(
      (left, right) =>
        right.requests -
        left.requests
    )
    .slice(
      0,
      DOMAIN_METRIC_MAX_PATHS_PER_BUCKET
    );
};

/*
|--------------------------------------------------------------------------
| MERGE PATH AGGREGATIONS
|--------------------------------------------------------------------------
|
| Existing bucket paths are combined with the current worker batch.
|
*/

export const mergeDomainMetricPaths = (
  existingPaths = [],
  incomingPaths = []
) => {
  const merged = new Map();

  for (const pathMetric of [
    ...existingPaths,
    ...incomingPaths,
  ]) {
    const path =
      normalizeDomainMetricPath(
        pathMetric.path
      );

    let current =
      merged.get(path);

    if (!current) {
      current =
        createPathAggregation(path);

      merged.set(path, current);
    }

    current.requests +=
      normalizeNonNegativeInteger(
        pathMetric.requests
      );

    current.bandwidthBytes +=
      normalizeNonNegativeInteger(
        pathMetric.bandwidthBytes
      );

    current.responseTimeTotalMs +=
      normalizeNonNegativeNumber(
        pathMetric.responseTimeTotalMs
      );

    current.responseTimeMaxMs =
      Math.max(
        current.responseTimeMaxMs,
        normalizeNonNegativeNumber(
          pathMetric.responseTimeMaxMs
        )
      );

    for (const statusGroup of [
      "2xx",
      "3xx",
      "4xx",
      "5xx",
    ]) {
      current.statusCodes[
        statusGroup
      ] +=
        normalizeNonNegativeInteger(
          pathMetric.statusCodes?.[
            statusGroup
          ]
        );
    }
  }

  return normalizePathArray(
    Array.from(
      merged.values()
    )
  );
};

/*
|--------------------------------------------------------------------------
| PERSIST AGGREGATION BUCKET
|--------------------------------------------------------------------------
*/

export const persistDomainMetricAggregation =
  async (aggregation) => {
    const existingMetric =
      await findDomainMetricBucket({
        serverId:
          aggregation.serverId,
        domainId:
          aggregation.domainId,
        interval:
          aggregation.interval,
        bucket:
          aggregation.bucket,
      });

    const existingPaths =
      existingMetric?.paths
        ? existingMetric.paths.map(
            (pathMetric) =>
              pathMetric.toObject
                ? pathMetric.toObject()
                : pathMetric
          )
        : [];

    const incomingPaths =
      Array.from(
        aggregation.paths.values()
      );

    const mergedPaths =
      mergeDomainMetricPaths(
        existingPaths,
        incomingPaths
      );

    const metric =
      await upsertDomainMetricBucket({
        serverId:
          aggregation.serverId,

        domainId:
          aggregation.domainId,

        domainName:
          aggregation.domainName,

        bucket:
          aggregation.bucket,

        interval:
          aggregation.interval,

        requests:
          aggregation.requests,

        bandwidthBytes:
          aggregation.bandwidthBytes,

        statusCodes:
          aggregation.statusCodes,

        methods:
          aggregation.methods,

        responseTimeTotalMs:
          aggregation.responseTime.totalMs,

        responseTimeMaxMs:
          aggregation.responseTime.maxMs,

        firstTrafficAt:
          aggregation.firstTrafficAt,

        lastTrafficAt:
          aggregation.lastTrafficAt,
      });

    const averageMs =
      metric.requests > 0
        ? metric.responseTime.totalMs /
          metric.requests
        : 0;

    await updateDomainMetricAverage({
      metricId: metric._id,
      averageMs,
    });

    await replaceDomainMetricPaths({
      metricId: metric._id,
      paths: mergedPaths,
    });

    return {
      metricId: metric._id,
      bucket: metric.bucket,
      interval: metric.interval,
      requests: metric.requests,
    };
  };

/*
|--------------------------------------------------------------------------
| PERSIST DOMAIN METRIC BATCH
|--------------------------------------------------------------------------
*/

export const persistDomainMetricBatch =
  async (
    entries,
    interval = DOMAIN_METRIC_DEFAULT_INTERVAL
  ) => {
    const aggregations =
      aggregateDomainMetricEntries(
        entries,
        interval
      );

    const results = [];

    for (
      const aggregation of aggregations
    ) {
      const result =
        await persistDomainMetricAggregation(
          aggregation
        );

      results.push(result);
    }

    return results;
  };

/*
|--------------------------------------------------------------------------
| RESOLVE METRIC RANGE
|--------------------------------------------------------------------------
*/

export const resolveDomainMetricRange = ({
  from,
  to,
}) => {
  const resolvedTo = to
    ? new Date(to)
    : new Date();

  if (
    Number.isNaN(
      resolvedTo.getTime()
    )
  ) {
    throw new Error(
      "Invalid domain metric range end"
    );
  }

  const resolvedFrom = from
    ? new Date(from)
    : new Date(
        resolvedTo.getTime() -
          DOMAIN_METRIC_DEFAULT_RANGE_MS
      );

  if (
    Number.isNaN(
      resolvedFrom.getTime()
    )
  ) {
    throw new Error(
      "Invalid domain metric range start"
    );
  }

  if (
    resolvedFrom >
    resolvedTo
  ) {
    throw new Error(
      "Domain metric range start must be before range end"
    );
  }

  return {
    from: resolvedFrom,
    to: resolvedTo,
  };
};

/*
|--------------------------------------------------------------------------
| GET DOMAIN METRIC OVERVIEW
|--------------------------------------------------------------------------
*/

export const getDomainMetricOverview =
  async ({
    serverId,
    domainId,
    interval = DOMAIN_METRIC_DEFAULT_INTERVAL,
    from,
    to,
  }) => {
    const range =
      resolveDomainMetricRange({
        from,
        to,
      });

    const metrics =
      await findDomainMetricsByRange({
        serverId,
        domainId,
        interval,
        ...range,
      });

    let requests = 0;
    let bandwidthBytes = 0;
    let responseTimeTotalMs = 0;
    let serverErrors = 0;

    const statusCodes =
      createZeroStatusCodes();

    const methods =
      createZeroMethods();

    for (const metric of metrics) {
      requests +=
        normalizeNonNegativeInteger(
          metric.requests
        );

      bandwidthBytes +=
        normalizeNonNegativeInteger(
          metric.bandwidthBytes
        );

      responseTimeTotalMs +=
        normalizeNonNegativeNumber(
          metric.responseTime?.totalMs
        );

      for (const statusGroup of [
        "2xx",
        "3xx",
        "4xx",
        "5xx",
      ]) {
        statusCodes[
          statusGroup
        ] +=
          normalizeNonNegativeInteger(
            metric.statusCodes?.[
              statusGroup
            ]
          );
      }

      for (
        const method of
        DOMAIN_METRIC_METHOD_VALUES
      ) {
        methods[method] +=
          normalizeNonNegativeInteger(
            metric.methods?.[method]
          );
      }
    }

    serverErrors =
      statusCodes["5xx"];

    const averageResponseTimeMs =
      requests > 0
        ? responseTimeTotalMs /
          requests
        : 0;

    const errorRate =
      requests > 0
        ? (serverErrors / requests) *
          100
        : 0;

    const latestTraffic =
      await findLatestDomainTraffic({
        serverId,
        domainId,
      });

    return {
      requests,
      bandwidthBytes,

      averageResponseTimeMs,
      errorRate,

      serverErrors,

      statusCodes,
      methods,

      lastTrafficAt:
        latestTraffic?.lastTrafficAt ??
        null,

      range,
      interval,
    };
  };

/*
|--------------------------------------------------------------------------
| GET DOMAIN METRIC TIMELINE
|--------------------------------------------------------------------------
*/

export const getDomainMetricTimeline =
  async ({
    serverId,
    domainId,
    interval = DOMAIN_METRIC_DEFAULT_INTERVAL,
    from,
    to,
  }) => {
    const range =
      resolveDomainMetricRange({
        from,
        to,
      });

    const metrics =
      await findDomainMetricsByRange({
        serverId,
        domainId,
        interval,
        ...range,
      });

    return metrics.map(
      (metric) => ({
        timestamp: metric.bucket,
        requests:
          metric.requests ?? 0,
        bandwidthBytes:
          metric.bandwidthBytes ?? 0,
        averageResponseTimeMs:
          metric.responseTime
            ?.averageMs ?? 0,
        errorCount:
          metric.statusCodes?.[
            "5xx"
          ] ?? 0,
      })
    );
  };

/*
|--------------------------------------------------------------------------
| GET DOMAIN STATUS DISTRIBUTION
|--------------------------------------------------------------------------
*/

export const getDomainMetricStatusDistribution =
  async ({
    serverId,
    domainId,
    interval = DOMAIN_METRIC_DEFAULT_INTERVAL,
    from,
    to,
  }) => {
    const overview =
      await getDomainMetricOverview({
        serverId,
        domainId,
        interval,
        from,
        to,
      });

    const total =
      Object.values(
        overview.statusCodes
      ).reduce(
        (sum, count) =>
          sum + count,
        0
      );

    const distribution = {};

    for (const statusGroup of [
      "2xx",
      "3xx",
      "4xx",
      "5xx",
    ]) {
      const count =
        overview.statusCodes[
          statusGroup
        ];

      distribution[
        statusGroup
      ] = {
        count,

        percentage:
          total > 0
            ? (count / total) * 100
            : 0,
      };
    }

    return {
      total,
      distribution,
      range: overview.range,
      interval:
        overview.interval,
    };
  };

/*
|--------------------------------------------------------------------------
| GET DOMAIN TOP PATHS
|--------------------------------------------------------------------------
*/

export const getDomainMetricTopPaths =
  async ({
    serverId,
    domainId,
    interval = DOMAIN_METRIC_DEFAULT_INTERVAL,
    from,
    to,
    limit =
      DOMAIN_METRIC_DEFAULT_TOP_PATHS_LIMIT,
  }) => {
    const range =
      resolveDomainMetricRange({
        from,
        to,
      });

    const metrics =
      await findDomainMetricsByRange({
        serverId,
        domainId,
        interval,
        ...range,
      });

    const paths = new Map();

    for (const metric of metrics) {
      for (
        const pathMetric of
        metric.paths ?? []
      ) {
        const path =
          normalizeDomainMetricPath(
            pathMetric.path
          );

        let current =
          paths.get(path);

        if (!current) {
          current =
            createPathAggregation(path);

          paths.set(
            path,
            current
          );
        }

        current.requests +=
          normalizeNonNegativeInteger(
            pathMetric.requests
          );

        current.bandwidthBytes +=
          normalizeNonNegativeInteger(
            pathMetric.bandwidthBytes
          );

        current.responseTimeTotalMs +=
          normalizeNonNegativeNumber(
            pathMetric.responseTimeTotalMs
          );

        current.responseTimeMaxMs =
          Math.max(
            current.responseTimeMaxMs,
            normalizeNonNegativeNumber(
              pathMetric.responseTimeMaxMs
            )
          );

        for (const statusGroup of [
          "2xx",
          "3xx",
          "4xx",
          "5xx",
        ]) {
          current.statusCodes[
            statusGroup
          ] +=
            normalizeNonNegativeInteger(
              pathMetric.statusCodes?.[
                statusGroup
              ]
            );
        }
      }
    }

    return Array.from(
      paths.values()
    )
      .sort(
        (left, right) =>
          right.requests -
          left.requests
      )
      .slice(0, limit)
      .map((pathMetric) => ({
        path: pathMetric.path,

        requests:
          pathMetric.requests,

        bandwidthBytes:
          pathMetric.bandwidthBytes,

        averageResponseTimeMs:
          pathMetric.requests > 0
            ? pathMetric.responseTimeTotalMs /
              pathMetric.requests
            : 0,

        maxResponseTimeMs:
          pathMetric.responseTimeMaxMs,

        statusCodes:
          pathMetric.statusCodes,
      }));
  };