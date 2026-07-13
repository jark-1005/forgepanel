import DomainMetric from "../../../models/DomainMetric.js";

/*
|--------------------------------------------------------------------------
| UPSERT DOMAIN METRIC BUCKET
|--------------------------------------------------------------------------
|
| Atomically creates or updates one domain metric bucket.
|
| The unique index:
|
| server + domain + interval + bucket
|
| protects against duplicate metric bucket documents.
|
| IMPORTANT:
|
| `averageMs` is NOT incremented.
|
| The repository stores:
|
| responseTime.totalMs
| requests
|
| The service layer recalculates the bucket average after aggregation.
|
*/

export const upsertDomainMetricBucket = async ({
  serverId,
  domainId,
  domainName,
  bucket,
  interval,
  requests,
  bandwidthBytes,
  statusCodes,
  methods,
  responseTimeTotalMs,
  responseTimeMaxMs,
  firstTrafficAt,
  lastTrafficAt,
}) => {
  const metric = await DomainMetric.findOneAndUpdate(
    {
      server: serverId,
      domain: domainId,
      interval,
      bucket,
    },
    {
      $setOnInsert: {
        server: serverId,
        domain: domainId,
        domainName,
        bucket,
        interval,
      },

      $inc: {
        requests,
        bandwidthBytes,

        "statusCodes.2xx":
          statusCodes["2xx"],
        "statusCodes.3xx":
          statusCodes["3xx"],
        "statusCodes.4xx":
          statusCodes["4xx"],
        "statusCodes.5xx":
          statusCodes["5xx"],

        "methods.GET":
          methods.GET,
        "methods.POST":
          methods.POST,
        "methods.PUT":
          methods.PUT,
        "methods.PATCH":
          methods.PATCH,
        "methods.DELETE":
          methods.DELETE,
        "methods.HEAD":
          methods.HEAD,
        "methods.OPTIONS":
          methods.OPTIONS,
        "methods.OTHER":
          methods.OTHER,

        "responseTime.totalMs":
          responseTimeTotalMs,
      },

      $max: {
        "responseTime.maxMs":
          responseTimeMaxMs,

        lastTrafficAt,
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  if (
    firstTrafficAt &&
    (
      !metric.firstTrafficAt ||
      firstTrafficAt <
        metric.firstTrafficAt
    )
  ) {
    metric.firstTrafficAt =
      firstTrafficAt;

    await metric.save();
  }

  return metric;
};

/*
|--------------------------------------------------------------------------
| UPDATE DOMAIN METRIC RESPONSE AVERAGE
|--------------------------------------------------------------------------
|
| Recalculates the persisted bucket average from:
|
| responseTime.totalMs / requests
|
| This operation runs after atomic metric increments.
|
*/

export const updateDomainMetricAverage = async ({
  metricId,
  averageMs,
}) => {
  return DomainMetric.findByIdAndUpdate(
    metricId,
    {
      $set: {
        "responseTime.averageMs":
          averageMs,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );
};

/*
|--------------------------------------------------------------------------
| REPLACE DOMAIN METRIC PATHS
|--------------------------------------------------------------------------
|
| Path aggregation is calculated and bounded by the service layer.
|
| The repository only persists the final normalized path array.
|
*/

export const replaceDomainMetricPaths = async ({
  metricId,
  paths,
}) => {
  return DomainMetric.findByIdAndUpdate(
    metricId,
    {
      $set: {
        paths,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );
};

/*
|--------------------------------------------------------------------------
| FIND DOMAIN METRIC BUCKET
|--------------------------------------------------------------------------
*/

export const findDomainMetricBucket = async ({
  serverId,
  domainId,
  interval,
  bucket,
}) => {
  return DomainMetric.findOne({
    server: serverId,
    domain: domainId,
    interval,
    bucket,
  });
};

/*
|--------------------------------------------------------------------------
| FIND DOMAIN METRICS BY RANGE
|--------------------------------------------------------------------------
|
| Returns metric buckets oldest-first.
|
| This order is required by timeline APIs.
|
*/

export const findDomainMetricsByRange = async ({
  serverId,
  domainId,
  interval,
  from,
  to,
}) => {
  return DomainMetric.find({
    server: serverId,
    domain: domainId,
    interval,

    bucket: {
      $gte: from,
      $lte: to,
    },
  })
    .sort({
      bucket: 1,
    })
    .lean();
};

/*
|--------------------------------------------------------------------------
| FIND LATEST DOMAIN TRAFFIC
|--------------------------------------------------------------------------
*/

export const findLatestDomainTraffic = async ({
  serverId,
  domainId,
}) => {
  return DomainMetric.findOne({
    server: serverId,
    domain: domainId,
    lastTrafficAt: {
      $ne: null,
    },
  })
    .sort({
      lastTrafficAt: -1,
    })
    .lean();
};

/*
|--------------------------------------------------------------------------
| DELETE EXPIRED METRIC BUCKETS
|--------------------------------------------------------------------------
|
| Retention cleanup is interval-aware.
|
*/

export const deleteExpiredDomainMetrics = async ({
  interval,
  before,
}) => {
  return DomainMetric.deleteMany({
    interval,

    bucket: {
      $lt: before,
    },
  });
};

/*
|--------------------------------------------------------------------------
| DELETE DOMAIN METRICS
|--------------------------------------------------------------------------
|
| Used when explicit permanent metric cleanup is required.
|
| Domain removal does NOT need to call this automatically.
|
| Keeping metrics after Domain deletion may be useful for operational audit
| and historical analytics.
|
*/

export const deleteDomainMetrics = async ({
  serverId,
  domainId,
}) => {
  return DomainMetric.deleteMany({
    server: serverId,
    domain: domainId,
  });
};

/*
|--------------------------------------------------------------------------
| COUNT DOMAIN METRIC BUCKETS
|--------------------------------------------------------------------------
|
| Primarily useful for metrics audits and future diagnostics.
|
*/

export const countDomainMetricBuckets = async ({
  serverId,
  domainId,
  interval,
  from,
  to,
}) => {
  return DomainMetric.countDocuments({
    server: serverId,
    domain: domainId,
    interval,

    bucket: {
      $gte: from,
      $lte: to,
    },
  });
};