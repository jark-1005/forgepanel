import fs from "node:fs/promises";
import path from "node:path";

import Domain from "../../../models/Domain.js";

import serverRepository from "../../servers/repositories/server.repository.js";

import sshPool from "../../../integrations/ssh/ssh.pool.js";

import nginxManager from "../../../integrations/nginx/nginx.manager.js";

import domainMetricsConfig from "../config/domain-metrics.config.js";

import {
  DOMAIN_METRIC_INTERVALS,
} from "../constants/domain-metrics.constants.js";

import {
  persistDomainMetricBatch,
} from "../services/domain-metrics.service.js";

import {
  deleteExpiredDomainMetrics,
} from "../repositories/domain-metrics.repository.js";

import {
  parseNginxMetricLogLine,
} from "../../../integrations/nginx/nginx.log-parser.js";

/*
|--------------------------------------------------------------------------
| DOMAIN METRICS WORKER STATE
|--------------------------------------------------------------------------
|
| The worker is single-flight inside one ForgePanel process.
|
*/

let running = false;
let stopping = false;

/*
|--------------------------------------------------------------------------
| CHECKPOINT
|--------------------------------------------------------------------------
|
| Checkpoints are scoped per ForgePanel server.
|
| Example:
|
| {
|   "version": 1,
|   "servers": {
|     "SERVER_ID": {
|       "inode": 123456,
|       "offset": 4821934,
|       "pending": ""
|     }
|   }
| }
|
*/

const CHECKPOINT_VERSION = 1;

const checkpointPath =
  process.env.DOMAIN_METRICS_CHECKPOINT_PATH?.trim() ||
  path.join(
    process.cwd(),
    "storage",
    "domain-metrics",
    "nginx-access.checkpoint.json"
  );

/*
|--------------------------------------------------------------------------
| CREATE EMPTY SERVER CHECKPOINT
|--------------------------------------------------------------------------
*/

const createEmptyServerCheckpoint = () => ({
  inode: null,
  offset: 0,
  pending: "",
});

/*
|--------------------------------------------------------------------------
| CREATE EMPTY CHECKPOINT
|--------------------------------------------------------------------------
*/

const createEmptyCheckpoint = () => ({
  version: CHECKPOINT_VERSION,
  servers: {},
});

/*
|--------------------------------------------------------------------------
| NORMALIZE SERVER CHECKPOINT
|--------------------------------------------------------------------------
*/

const normalizeServerCheckpoint = (
  checkpoint
) => {
  if (
    !checkpoint ||
    typeof checkpoint !== "object"
  ) {
    return createEmptyServerCheckpoint();
  }

  const inode =
    checkpoint.inode === null ||
    checkpoint.inode === undefined
      ? null
      : Number(checkpoint.inode);

  const offset =
    Number(checkpoint.offset);

  const pending =
    typeof checkpoint.pending === "string"
      ? checkpoint.pending
      : "";

  return {
    inode:
      Number.isSafeInteger(inode) &&
      inode >= 0
        ? inode
        : null,

    offset:
      Number.isSafeInteger(offset) &&
      offset >= 0
        ? offset
        : 0,

    pending:
      Buffer.byteLength(
        pending,
        "utf8"
      ) <=
      domainMetricsConfig.maxPendingBytes
        ? pending
        : "",
  };
};

/*
|--------------------------------------------------------------------------
| NORMALIZE CHECKPOINT
|--------------------------------------------------------------------------
*/

const normalizeCheckpoint = (
  checkpoint
) => {
  if (
    !checkpoint ||
    typeof checkpoint !== "object"
  ) {
    return createEmptyCheckpoint();
  }

  const servers = {};

  if (
    checkpoint.servers &&
    typeof checkpoint.servers === "object"
  ) {
    for (
      const [
        serverId,
        serverCheckpoint,
      ] of Object.entries(
        checkpoint.servers
      )
    ) {
      servers[serverId] =
        normalizeServerCheckpoint(
          serverCheckpoint
        );
    }
  }

  return {
    version: CHECKPOINT_VERSION,
    servers,
  };
};

/*
|--------------------------------------------------------------------------
| LOAD CHECKPOINT
|--------------------------------------------------------------------------
*/

const loadCheckpoint = async () => {
  try {
    const content =
      await fs.readFile(
        checkpointPath,
        "utf8"
      );

    return normalizeCheckpoint(
      JSON.parse(content)
    );
  } catch (error) {
    if (
      error?.code === "ENOENT" ||
      error instanceof SyntaxError
    ) {
      return createEmptyCheckpoint();
    }

    throw error;
  }
};

/*
|--------------------------------------------------------------------------
| SAVE CHECKPOINT
|--------------------------------------------------------------------------
*/

const saveCheckpoint = async (
  checkpoint
) => {
  const directory =
    path.dirname(checkpointPath);

  await fs.mkdir(
    directory,
    {
      recursive: true,
    }
  );

  const temporaryPath =
    `${checkpointPath}.${process.pid}.tmp`;

  const content =
    JSON.stringify(
      normalizeCheckpoint(
        checkpoint
      ),
      null,
      2
    );

  await fs.writeFile(
    temporaryPath,
    content,
    "utf8"
  );

  await fs.rename(
    temporaryPath,
    checkpointPath
  );
};

/*
|--------------------------------------------------------------------------
| GET SERVER CHECKPOINT
|--------------------------------------------------------------------------
*/

const getServerCheckpoint = (
  checkpoint,
  serverId
) => {
  return normalizeServerCheckpoint(
    checkpoint.servers[
      String(serverId)
    ]
  );
};

/*
|--------------------------------------------------------------------------
| SET SERVER CHECKPOINT
|--------------------------------------------------------------------------
*/

const setServerCheckpoint = (
  checkpoint,
  serverId,
  serverCheckpoint
) => {
  checkpoint.servers[
    String(serverId)
  ] = normalizeServerCheckpoint(
    serverCheckpoint
  );
};

/*
|--------------------------------------------------------------------------
| RECONCILE SERVER CHECKPOINT
|--------------------------------------------------------------------------
|
| Handles:
|
| inode changed -> log rotation
| file shrank   -> truncate/recreate
|
*/

const reconcileServerCheckpoint = ({
  checkpoint,
  logIdentity,
}) => {
  if (
    checkpoint.inode !== null &&
    checkpoint.inode !==
      logIdentity.inode
  ) {
    return {
      inode: logIdentity.inode,
      offset: 0,
      pending: "",
    };
  }

  if (
    checkpoint.offset >
    logIdentity.size
  ) {
    return {
      inode: logIdentity.inode,
      offset: 0,
      pending: "",
    };
  }

  return {
    ...checkpoint,
    inode: logIdentity.inode,
  };
};

/*
|--------------------------------------------------------------------------
| SPLIT COMPLETE LOG LINES
|--------------------------------------------------------------------------
*/

const splitCompleteLogLines = (
  content
) => {
  const parts = content.split("\n");

  const pending =
    parts.pop() ?? "";

  const lines = parts
    .map((line) =>
      line.endsWith("\r")
        ? line.slice(0, -1)
        : line
    )
    .filter(Boolean);

  return {
    lines,
    pending,
  };
};

/*
|--------------------------------------------------------------------------
| PARSE METRIC LINES
|--------------------------------------------------------------------------
*/

const parseMetricLines = (
  lines
) => {
  const entries = [];

  for (const line of lines) {
    if (
      Buffer.byteLength(
        line,
        "utf8"
      ) >
      domainMetricsConfig.maxLogLineBytes
    ) {
      continue;
    }

    const entry =
      parseNginxMetricLogLine(line);

    if (!entry) {
      continue;
    }

    entries.push(entry);
  }

  return entries;
};

/*
|--------------------------------------------------------------------------
| RESOLVE SERVER DOMAINS
|--------------------------------------------------------------------------
|
| IMPORTANT:
|
| Domain resolution is scoped by:
|
| server + domain
|
| The same domain name may exist on different ForgePanel servers.
|
*/

const resolveMetricDomains = async ({
  serverId,
  parsedEntries,
}) => {
  const domainNames = [
    ...new Set(
      parsedEntries
        .map((entry) =>
          entry.domainName
        )
        .filter(Boolean)
    ),
  ];

  if (domainNames.length === 0) {
    return [];
  }

  const domains = await Domain.find({
    server: serverId,

    domain: {
      $in: domainNames,
    },
  })
    .select({
      _id: 1,
      server: 1,
      domain: 1,
    })
    .lean();

  const domainMap = new Map(
    domains.map((domain) => [
      domain.domain,
      domain,
    ])
  );

  const entries = [];

  for (
    const parsedEntry of parsedEntries
  ) {
    const domain =
      domainMap.get(
        parsedEntry.domainName
      );

    if (!domain) {
      continue;
    }

    entries.push({
      ...parsedEntry,

      serverId:
        domain.server,

      domainId:
        domain._id,

      domainName:
        domain.domain,
    });
  }

  return entries;
};

/*
|--------------------------------------------------------------------------
| GET SERVER SSH
|--------------------------------------------------------------------------
|
| Uses the same credential-aware background SSH flow as Domain Health.
|
*/

const getServerSSH = async (
  serverId
) => {
  const server =
    await serverRepository.findByIdWithCredentials(
      serverId
    );

  if (!server) {
    return null;
  }

  const ssh =
    await sshPool.get(server);

  return {
    server,
    ssh,
  };
};

/*
|--------------------------------------------------------------------------
| PROCESS SERVER LOG CHUNK
|--------------------------------------------------------------------------
|
| Persistence completes before checkpoint advancement.
|
| This provides at-least-once ingestion.
|
*/

const processServerLogChunk = async ({
  serverId,
  ssh,
  checkpoint,
}) => {
  const logIdentity =
    await nginxManager.inspectMetricsLog(
      ssh
    );

  if (!logIdentity.exists) {
    return {
      checkpoint,
      processedLines: 0,
      persistedEntries: 0,
      bytesRead: 0,
      hasMore: false,
      unavailable: true,
    };
  }

  const reconciledCheckpoint =
    reconcileServerCheckpoint({
      checkpoint,
      logIdentity,
    });

  /*
  |--------------------------------------------------------------------------
  | PROCESS CHECKPOINT PENDING DATA FIRST
  |--------------------------------------------------------------------------
  |
  | `pending` may contain complete deferred lines when maxBatchLines was hit.
  |
  */

  if (
    reconciledCheckpoint.pending.includes(
      "\n"
    )
  ) {
    const pendingParts =
      reconciledCheckpoint.pending.split(
        "\n"
      );

    const batchLines =
      pendingParts.slice(
        0,
        domainMetricsConfig.maxBatchLines
      );

    const remainingPending =
      pendingParts
        .slice(
          domainMetricsConfig.maxBatchLines
        )
        .join("\n");

    const parsedEntries =
      parseMetricLines(batchLines);

    const metricEntries =
      await resolveMetricDomains({
        serverId,
        parsedEntries,
      });

    if (metricEntries.length > 0) {
      await persistDomainMetricBatch(
        metricEntries,
        DOMAIN_METRIC_INTERVALS.MINUTE
      );
    }

    return {
      checkpoint: {
        ...reconciledCheckpoint,
        pending: remainingPending,
      },

      processedLines:
        batchLines.length,

      persistedEntries:
        metricEntries.length,

      bytesRead: 0,

      hasMore:
        remainingPending.includes(
          "\n"
        ) ||
        reconciledCheckpoint.offset <
          logIdentity.size,

      unavailable: false,
    };
  }

  if (
    reconciledCheckpoint.offset >=
    logIdentity.size
  ) {
    return {
      checkpoint:
        reconciledCheckpoint,

      processedLines: 0,
      persistedEntries: 0,
      bytesRead: 0,
      hasMore: false,
      unavailable: false,
    };
  }

  const remainingBytes =
    logIdentity.size -
    reconciledCheckpoint.offset;

  const readLength = Math.min(
    remainingBytes,
    domainMetricsConfig.readChunkBytes
  );

  const {
    bytesRead,
    content,
  } =
    await nginxManager.readMetricsLogChunk(
      ssh,
      {
        offset:
          reconciledCheckpoint.offset,

        length:
          readLength,
      }
    );

  if (bytesRead === 0) {
    return {
      checkpoint:
        reconciledCheckpoint,

      processedLines: 0,
      persistedEntries: 0,
      bytesRead: 0,
      hasMore: false,
      unavailable: false,
    };
  }

  const combinedContent =
    reconciledCheckpoint.pending +
    content;

  const {
    lines,
    pending,
  } = splitCompleteLogLines(
    combinedContent
  );

  const batchLines =
    lines.slice(
      0,
      domainMetricsConfig.maxBatchLines
    );

  const remainingLines =
    lines.slice(
      domainMetricsConfig.maxBatchLines
    );

  const pendingParts = [
    ...remainingLines,
  ];

  if (pending) {
    pendingParts.push(pending);
  }

  const nextPending =
    pendingParts.join("\n");

  if (
    Buffer.byteLength(
      nextPending,
      "utf8"
    ) >
    domainMetricsConfig.maxPendingBytes
  ) {
    throw new Error(
      `Domain metrics pending buffer exceeded safety limit for server ${serverId}`
    );
  }

  const parsedEntries =
    parseMetricLines(batchLines);

  const metricEntries =
    await resolveMetricDomains({
      serverId,
      parsedEntries,
    });

  if (metricEntries.length > 0) {
    await persistDomainMetricBatch(
      metricEntries,
      DOMAIN_METRIC_INTERVALS.MINUTE
    );
  }

  return {
    checkpoint: {
      inode:
        logIdentity.inode,

      offset:
        reconciledCheckpoint.offset +
        bytesRead,

      pending:
        nextPending,
    },

    processedLines:
      batchLines.length,

    persistedEntries:
      metricEntries.length,

    bytesRead,

    hasMore:
      reconciledCheckpoint.offset +
        bytesRead <
        logIdentity.size ||
      nextPending.includes("\n"),

    unavailable: false,
  };
};

/*
|--------------------------------------------------------------------------
| COLLECT SERVER METRICS
|--------------------------------------------------------------------------
*/

const collectServerMetrics = async ({
  serverId,
  checkpoint,
}) => {
  const connection =
    await getServerSSH(serverId);

  if (!connection) {
    return {
      skipped: true,
      reason: "server_not_found",
    };
  }

  const {
    ssh,
  } = connection;

  /*
  |--------------------------------------------------------------------------
  | ENSURE FORGEPANEL METRICS NGINX CONFIG
  |--------------------------------------------------------------------------
  |
  | Every ForgePanel-managed server that owns Domain records must expose the
  | dedicated machine-readable metrics access log.
  |
  */

  const metricsConfig =
    await nginxManager.inspectMetricsLogConfig(
      ssh
    );

  const expectedConfig =
    nginxManager.buildMetricsLogConfig();

  const configMatches =
    metricsConfig.exists &&
    metricsConfig.config?.trim() ===
      expectedConfig.trim();

  if (!configMatches) {
    console.log(
      `[Domain Metrics] Installing Nginx metrics config on server ${serverId}`
    );

    await nginxManager.installMetricsLogConfig(
      ssh
    );

    console.log(
      `[Domain Metrics] Nginx metrics config installed on server ${serverId}`
    );
  }

  let serverCheckpoint =
    getServerCheckpoint(
      checkpoint,
      serverId
    );

  let cycles = 0;
  let processedLines = 0;
  let persistedEntries = 0;
  let bytesRead = 0;
  let unavailable = false;

  while (
    cycles <
    domainMetricsConfig.maxCyclesPerRun
  ) {
    const result =
      await processServerLogChunk({
        serverId,
        ssh,
        checkpoint:
          serverCheckpoint,
      });

    serverCheckpoint =
      result.checkpoint;

    processedLines +=
      result.processedLines;

    persistedEntries +=
      result.persistedEntries;

    bytesRead +=
      result.bytesRead;

    unavailable =
      result.unavailable;

    setServerCheckpoint(
      checkpoint,
      serverId,
      serverCheckpoint
    );

    await saveCheckpoint(
      checkpoint
    );

    cycles += 1;

    if (
      unavailable ||
      !result.hasMore
    ) {
      break;
    }
  }

  return {
    skipped: false,

    serverId:
      String(serverId),

    metricsConfigInstalled:
      !configMatches,

    cycles,

    processedLines,

    persistedEntries,

    bytesRead,

    unavailable,
  };
};

/*
|--------------------------------------------------------------------------
| FIND METRICS SERVERS
|--------------------------------------------------------------------------
|
| Metrics collection only needs servers that currently own Domain documents.
|
*/

const findMetricServerIds = async () => {
  return Domain.distinct("server");
};

/*
|--------------------------------------------------------------------------
| CLEAN EXPIRED METRICS
|--------------------------------------------------------------------------
*/

export const cleanupExpiredDomainMetrics =
  async () => {
    const now = Date.now();

    const results = {};

    for (
      const interval of
      Object.values(
        DOMAIN_METRIC_INTERVALS
      )
    ) {
      const retentionDays =
        domainMetricsConfig
          .retentionDays[
          interval
        ];

      const before = new Date(
        now -
          retentionDays *
            24 *
            60 *
            60 *
            1000
      );

      const result =
        await deleteExpiredDomainMetrics({
          interval,
          before,
        });

      results[interval] =
        result.deletedCount ?? 0;
    }

    return results;
  };

/*
|--------------------------------------------------------------------------
| RUN DOMAIN METRICS WORKER
|--------------------------------------------------------------------------
*/

export const runDomainMetricsWorker =
  async () => {
    if (
      running ||
      stopping ||
      !domainMetricsConfig.workerEnabled
    ) {
      return {
        skipped: true,
      };
    }

    running = true;

    try {
      const checkpoint =
        await loadCheckpoint();

      const serverIds =
        await findMetricServerIds();

      const servers = [];

      for (
        const serverId of serverIds
      ) {
        if (stopping) {
          break;
        }

        try {
          const result =
            await collectServerMetrics({
              serverId,
              checkpoint,
            });

          servers.push(result);
        } catch (error) {
          console.error(
            `[Domain Metrics] Server ${serverId} collection failed:`,
            error
          );

          servers.push({
            skipped: false,
            serverId:
              String(serverId),
            failed: true,
            error:
              error?.message ||
              "Metrics collection failed",
          });
        }
      }

      return {
        skipped: false,
        serverCount:
          serverIds.length,
        servers,
      };
    } finally {
      running = false;
    }
  };

/*
|--------------------------------------------------------------------------
| WORKER STOP STATE
|--------------------------------------------------------------------------
*/

export const stopDomainMetricsWorker =
  () => {
    stopping = true;
  };

/*
|--------------------------------------------------------------------------
| WORKER RESUME STATE
|--------------------------------------------------------------------------
*/

export const resumeDomainMetricsWorker =
  () => {
    stopping = false;
  };

/*
|--------------------------------------------------------------------------
| WORKER STATE
|--------------------------------------------------------------------------
*/

export const getDomainMetricsWorkerState =
  () => ({
    running,
    stopping,

    enabled:
      domainMetricsConfig.workerEnabled,

    checkpointPath,
  });