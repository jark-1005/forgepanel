// backend/modules/domains/services/domain-logs.service.js

import domainRepository from "../repositories/domains.repository.js";

import serverRepository from "../../servers/repositories/server.repository.js";

import sshPool from "../../../integrations/ssh/ssh.pool.js";

import nginxManager from "../../../integrations/nginx/nginx.manager.js";
import domainsHelpers from "../helpers/domains.helpers.js";

import AppError from "../../../utils/AppError.js";
import {
  DOMAIN_LOG_LIMITS,
  DOMAIN_LOG_STATUS_GROUP_RANGES,
} from "../constants/domain-logs.constants.js";

import {
  parseDomainAccessLogs,
} from "../parsers/domain-access-log.parser.js";

import {
  parseDomainErrorLogs,
} from "../parsers/domain-error-log.parser.js";
const normalizeDomain = (value) =>
  typeof value === "string"
    ? value.trim().toLowerCase()
    : "";

const normalizeMethod = (value) =>
  typeof value === "string"
    ? value.trim().toUpperCase()
    : null;

const normalizeSearch = (value) =>
  typeof value === "string"
    ? value.trim().toLowerCase()
    : null;

const toInteger = (value, fallback) => {
  const number = Number(value);

  if (!Number.isInteger(number)) {
    return fallback;
  }

  return number;
};



const matchesDomain = (log, domainName) => {
  const expectedDomain = normalizeDomain(domainName);

  if (!expectedDomain) {
    return false;
  }

  const logDomain = normalizeDomain(log?.domain);
  const logHost = normalizeDomain(log?.host);

  return logDomain === expectedDomain || logHost === expectedDomain;
};

const matchesStatus = (log, statusFilter) => {
  if (!statusFilter) {
    return true;
  }

  if (log?.type !== "access") {
    return false;
  }

  const status = Number(log.status);

  if (!Number.isInteger(status)) {
    return false;
  }

  const normalizedStatus = String(statusFilter).trim().toLowerCase();

  const groupRange =
    DOMAIN_LOG_STATUS_GROUP_RANGES[normalizedStatus];

  if (groupRange) {
    return status >= groupRange.min && status <= groupRange.max;
  }

  return status === Number(normalizedStatus);
};

const matchesMethod = (log, methodFilter) => {
  if (!methodFilter) {
    return true;
  }

  return log?.method === normalizeMethod(methodFilter);
};

const matchesSearch = (log, searchFilter) => {
  if (!searchFilter) {
    return true;
  }

  const search = normalizeSearch(searchFilter);

  if (!search) {
    return true;
  }

  const searchableValues = [
    log?.path,
    log?.message,
    log?.upstream,
  ];

  return searchableValues.some(
    (value) =>
      typeof value === "string" &&
      value.toLowerCase().includes(search)
  );
};

const sortNewestFirst = (logs) =>
  [...logs].sort(
    (left, right) =>
      new Date(right.timestamp).getTime() -
      new Date(left.timestamp).getTime()
  );

const stripInternalFields = (log) => {
  const {
    domain,
    host,
    ...publicLog
  } = log;

  return publicLog;
};

class DomainLogsService {
async _getDomainContext(
  domainId,
  user
) {
  domainsHelpers.assertObjectId(
    domainId,
    "domainId"
  );

  if (!user?._id) {
    throw new AppError(
      "Unauthorized.",
      401
    );
  }

  const domain =
    await domainRepository.findById(
      domainId
    );

  if (!domain) {
    throw new AppError(
      "Domain not found.",
      404
    );
  }

  const server =
    await serverRepository.findByIdWithCredentials(
      domain.server
    );

  if (!server) {
    throw new AppError(
      "Server not found.",
      404
    );
  }

  if (
    !domainsHelpers.isOwner(
      server,
      user
    )
  ) {
    throw new AppError(
      "You do not have access to this server.",
      403
    );
  }

  const ssh =
    await sshPool.get(
      server
    );

  return {
    domain,
    server,
    ssh,
  };
}
async _readLogs(
  ssh,
  type
) {
  if (type === "access") {
    const content =
      await nginxManager.readAccessLogs(
        ssh,
        DOMAIN_LOG_LIMITS.DEFAULT_READ_WINDOW_LINES
      );

    return parseDomainAccessLogs(
      content
    );
  }

  if (type === "error") {
    const content =
      await nginxManager.readErrorLogs(
        ssh,
        DOMAIN_LOG_LIMITS.DEFAULT_READ_WINDOW_LINES
      );

    return parseDomainErrorLogs(
      content
    );
  }

  const accessContent =
    await nginxManager.readAccessLogs(
      ssh,
      DOMAIN_LOG_LIMITS.DEFAULT_READ_WINDOW_LINES
    );

  const errorContent =
    await nginxManager.readErrorLogs(
      ssh,
      DOMAIN_LOG_LIMITS.DEFAULT_READ_WINDOW_LINES
    );

  return [
    ...parseDomainAccessLogs(
      accessContent
    ),

    ...parseDomainErrorLogs(
      errorContent
    ),
  ];
}

  _filterLogs(logs, domainName, query = {}) {
    return logs.filter((log) => {
      if (!matchesDomain(log, domainName)) {
        return false;
      }

      if (!matchesStatus(log, query.status)) {
        return false;
      }

      if (!matchesMethod(log, query.method)) {
        return false;
      }

      if (!matchesSearch(log, query.search)) {
        return false;
      }

      return true;
    });
  }

async getLogs(
  domainId,
  user,
  query = {}
) {
  const {
    domain,
    server,
    ssh,
  } = await this._getDomainContext(
    domainId,
    user
  );

  try {
    const limit = Math.min(
      toInteger(
        query.limit,
        DOMAIN_LOG_LIMITS.DEFAULT_LOG_LIMIT
      ),
      DOMAIN_LOG_LIMITS.MAX_LOG_LIMIT
    );

    const logs =
      await this._readLogs(
        ssh,
        query.type
      );

    const filteredLogs =
      this._filterLogs(
        logs,
        domain.domain,
        query
      );

    const result =
      sortNewestFirst(
        filteredLogs
      )
        .slice(0, limit)
        .map(
          stripInternalFields
        );

    return {
      logs: result,
      count: result.length,
    };
  } finally {
    sshPool.release(
      server._id
    );
  }
}

async getTail(
  domainId,
  user,
  query = {}
) {
  const {
    domain,
    server,
    ssh,
  } = await this._getDomainContext(
    domainId,
    user
  );

  try {
    const lines = Math.min(
      toInteger(
        query.lines,
        DOMAIN_LOG_LIMITS.DEFAULT_TAIL_LINES
      ),
      DOMAIN_LOG_LIMITS.MAX_TAIL_LINES
    );

    const logs =
      await this._readLogs(
        ssh,
        query.type
      );

    const filteredLogs =
      this._filterLogs(
        logs,
        domain.domain,
        query
      );

    const result =
      sortNewestFirst(
        filteredLogs
      )
        .slice(0, lines)
        .map(
          stripInternalFields
        );

    return {
      logs: result,
      lines,
    };
  } finally {
    sshPool.release(
      server._id
    );
  }
}

 async getSummary(
  domainId,
  user
) {
  const {
    domain,
    server,
    ssh,
  } = await this._getDomainContext(
    domainId,
    user
  );

  try {
    const logs =
      await this._readLogs(
        ssh
      );

    const domainLogs =
      logs.filter((log) =>
        matchesDomain(
          log,
          domain.domain
        )
      );

    const accessLogs =
      domainLogs.filter(
        (log) =>
          log.type === "access"
      );

    const errorLogs =
      domainLogs.filter(
        (log) =>
          log.type === "error"
      );

    const warnings =
      errorLogs.filter(
        (log) =>
          log.level === "warn"
      ).length;

    const errors =
      errorLogs.filter(
        (log) =>
          log.level === "error"
      ).length;

    const critical =
      errorLogs.filter(
        (log) =>
          [
            "crit",
            "alert",
            "emerg",
          ].includes(
            log.level
          )
      ).length;

    const sortedLogs =
      sortNewestFirst(
        domainLogs
      );

    return {
      total:
        domainLogs.length,

      accessLogs:
        accessLogs.length,

      errorLogs:
        errorLogs.length,

      warnings,

      errors,

      critical,

      lastLogAt:
        sortedLogs[0]
          ?.timestamp ||
        null,
    };
  } finally {
    sshPool.release(
      server._id
    );
  }
}
}

export const domainLogsService = new DomainLogsService();