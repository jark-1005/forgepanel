import mongoose from "mongoose";

import constants from "../constants/domains.constants.js";

import AppError from "../../../utils/AppError.js";

const {
  DOMAIN_REGEX,
  DIR_REGEX,
  DOMAIN_TYPES,
  DOMAIN_MODES,
} = constants;

import {
  DOMAIN_METRIC_INTERVAL_VALUES,
  DOMAIN_METRIC_MAX_RANGE_MS,
  DOMAIN_METRIC_MAX_TOP_PATHS_LIMIT,
} from "../constants/domain-metrics.constants.js";
import {
  DOMAIN_LOG_TYPE_VALUES,
  DOMAIN_LOG_STATUS_GROUP_VALUES,
  DOMAIN_LOG_METHOD_VALUES,
  DOMAIN_LOG_LIMITS,
  DOMAIN_LOG_STATUS_CODE,
} from "../constants/domain-logs.constants.js";
function isNonEmptyString(
  value
) {
  return (
    typeof value === "string" &&
    value.trim().length > 0
  );
}

function validateObjectId(
  value,
  fieldName
) {
  if (
    !mongoose.Types.ObjectId.isValid(
      value
    )
  ) {
    throw new AppError(
      `${fieldName} is invalid.`,
      400
    );
  }
}

const validateServerId =
  (source = "params") =>
  (
    req,
    res,
    next
  ) => {
    try {
      validateObjectId(
        req[source]?.serverId,
        "serverId"
      );

      next();
    } catch (error) {
      next(error);
    }
  };

const validateDomainId = (
  req,
  res,
  next
) => {
  try {
    validateObjectId(
      req.params.domainId,
      "domainId"
    );

    next();
  } catch (error) {
    next(error);
  }
};

function validateModePayload(
  body,
  {
    partial = false,
  } = {}
) {
  const {
    mode,
    documentRoot,
    proxyHost,
    proxyPort,
    redirectTo,
  } = body;

  if (
    !partial ||
    mode !== undefined
  ) {
    if (
      !Object.values(
        DOMAIN_MODES
      ).includes(mode)
    ) {
      throw new AppError(
        `mode must be one of: ${Object.values(
          DOMAIN_MODES
        ).join(", ")}.`,
        400
      );
    }
  }

  const effectiveMode =
    mode;

  if (
    effectiveMode ===
    DOMAIN_MODES.STATIC
  ) {
    if (
      !isNonEmptyString(
        documentRoot
      ) ||
      !DIR_REGEX.test(
        documentRoot
      )
    ) {
      throw new AppError(
        "A valid absolute documentRoot is required for static mode.",
        400
      );
    }
  }

  if (
    effectiveMode ===
    DOMAIN_MODES.PROXY
  ) {
    const port =
      Number(proxyPort);

    if (
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535
    ) {
      throw new AppError(
        "A valid proxyPort is required for proxy mode.",
        400
      );
    }

    if (
      proxyHost !== undefined &&
      ![
        "127.0.0.1",
        "localhost",
      ].includes(proxyHost)
    ) {
      throw new AppError(
        "proxyHost must currently be 127.0.0.1 or localhost.",
        400
      );
    }
  }

  if (
    effectiveMode ===
    DOMAIN_MODES.REDIRECT
  ) {
    if (
      !isNonEmptyString(
        redirectTo
      )
    ) {
      throw new AppError(
        "redirectTo is required for redirect mode.",
        400
      );
    }

    let target;

    try {
      target =
        new URL(
          redirectTo
        );
    } catch {
      throw new AppError(
        "redirectTo must be a valid URL.",
        400
      );
    }

    if (
      ![
        "http:",
        "https:",
      ].includes(
        target.protocol
      )
    ) {
      throw new AppError(
        "redirectTo must use http or https.",
        400
      );
    }
  }
}

const validateCreateDomain = (
  req,
  res,
  next
) => {
  try {
    const {
      projectId,
      domain,
      type,
      isPrimary,
    } = req.body;

    if (
      !isNonEmptyString(
        domain
      ) ||
      !DOMAIN_REGEX.test(
        domain.trim()
      )
    ) {
      throw new AppError(
        "A valid domain is required.",
        400
      );
    }

    if (
      !Object.values(
        DOMAIN_TYPES
      ).includes(type)
    ) {
      throw new AppError(
        `type must be one of: ${Object.values(
          DOMAIN_TYPES
        ).join(", ")}.`,
        400
      );
    }

    if (
      projectId !== undefined &&
      projectId !== null &&
      projectId !== ""
    ) {
      validateObjectId(
        projectId,
        "projectId"
      );
    }

    if (
      isPrimary !== undefined &&
      typeof isPrimary !==
        "boolean"
    ) {
      throw new AppError(
        "isPrimary must be a boolean.",
        400
      );
    }

    validateModePayload(
      req.body
    );

    next();
  } catch (error) {
    next(error);
  }
};

const validateUpdateDomain = (
  req,
  res,
  next
) => {
  try {
    const body =
      req.body ?? {};

    const allowedFields =
      new Set([
        "domain",
        "mode",
        "documentRoot",
        "proxyHost",
        "proxyPort",
        "redirectTo",
        "isPrimary",
      ]);

    for (
      const field of
      Object.keys(body)
    ) {
      if (
        !allowedFields.has(
          field
        )
      ) {
        throw new AppError(
          `Unsupported domain update field: ${field}.`,
          400
        );
      }
    }

    if (
      body.domain !==
      undefined
    ) {
      if (
        typeof body.domain !==
        "string"
      ) {
        throw new AppError(
          "Domain must be a string.",
          400
        );
      }

      const normalizedDomain =
        body.domain
          .trim()
          .toLowerCase();

      if (
        !normalizedDomain ||
        normalizedDomain.length >
          253
      ) {
        throw new AppError(
          "Invalid domain.",
          400
        );
      }

      const domainPattern =
        /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

      if (
        !domainPattern.test(
          normalizedDomain
        )
      ) {
        throw new AppError(
          "Invalid domain.",
          400
        );
      }

      req.body.domain =
        normalizedDomain;
    }

    if (
      body.mode !==
        undefined &&
      ![
        "static",
        "proxy",
        "redirect",
      ].includes(
        body.mode
      )
    ) {
      throw new AppError(
        "Invalid domain mode.",
        400
      );
    }

    if (
      body.documentRoot !==
        undefined &&
      body.documentRoot !==
        null &&
      typeof body.documentRoot !==
        "string"
    ) {
      throw new AppError(
        "Document root must be a string or null.",
        400
      );
    }

    if (
      body.proxyHost !==
        undefined &&
      body.proxyHost !==
        null &&
      typeof body.proxyHost !==
        "string"
    ) {
      throw new AppError(
        "Proxy host must be a string or null.",
        400
      );
    }

    if (
      body.proxyPort !==
        undefined &&
      body.proxyPort !==
        null
    ) {
      const proxyPort =
        Number(
          body.proxyPort
        );

      if (
        !Number.isInteger(
          proxyPort
        ) ||
        proxyPort < 1 ||
        proxyPort > 65535
      ) {
        throw new AppError(
          "Proxy port must be between 1 and 65535.",
          400
        );
      }

      req.body.proxyPort =
        proxyPort;
    }

    if (
      body.redirectTo !==
        undefined &&
      body.redirectTo !==
        null &&
      typeof body.redirectTo !==
        "string"
    ) {
      throw new AppError(
        "Redirect target must be a string or null.",
        400
      );
    }

    if (
      body.isPrimary !==
        undefined &&
      typeof body.isPrimary !==
        "boolean"
    ) {
      throw new AppError(
        "isPrimary must be a boolean.",
        400
      );
    }

    next();
  } catch (error) {
    next(error);
  }
}

const validateActivityQuery = (
  req,
  res,
  next
) => {
  try {
    const {
      action,
      status,
      actorType,
      page,
      limit,
    } = req.query;

    const allowedQueryFields =
      new Set([
        "action",
        "status",
        "actorType",
        "page",
        "limit",
      ]);

    for (
      const field of
      Object.keys(req.query)
    ) {
      if (
        !allowedQueryFields.has(
          field
        )
      ) {
        throw new AppError(
          `Unsupported activity query field: ${field}.`,
          400
        );
      }
    }

    if (
      action !== undefined &&
      !isNonEmptyString(action)
    ) {
      throw new AppError(
        "Activity action must be a non-empty string.",
        400
      );
    }

    if (
      status !== undefined &&
      ![
        "processing",
        "success",
        "warning",
        "failed",
      ].includes(status)
    ) {
      throw new AppError(
        "Invalid activity status.",
        400
      );
    }

    if (
      actorType !== undefined &&
      ![
        "user",
        "system",
        "worker",
        "api",
      ].includes(actorType)
    ) {
      throw new AppError(
        "Invalid activity actor type.",
        400
      );
    }

    if (page !== undefined) {
      const parsedPage =
        Number(page);

      if (
        !Number.isInteger(
          parsedPage
        ) ||
        parsedPage < 1
      ) {
        throw new AppError(
          "Activity page must be a positive integer.",
          400
        );
      }

      req.query.page =
        parsedPage;
    }

    if (limit !== undefined) {
      const parsedLimit =
        Number(limit);

      if (
        !Number.isInteger(
          parsedLimit
        ) ||
        parsedLimit < 1 ||
        parsedLimit > 100
      ) {
        throw new AppError(
          "Activity limit must be between 1 and 100.",
          400
        );
      }

      req.query.limit =
        parsedLimit;
    }

    next();
  } catch (error) {
    next(error);
  }
};



/*
|--------------------------------------------------------------------------
| DOMAIN METRICS QUERY VALIDATION
|--------------------------------------------------------------------------
*/

function parseMetricDate(
  value,
  fieldName
) {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    throw new AppError(
      `${fieldName} must be a valid ISO date.`,
      400
    );
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    throw new AppError(
      `${fieldName} must be a valid ISO date.`,
      400
    );
  }

  return date;
}

function validateMetricRange(
  req
) {
  const {
    from,
    to,
  } = req.query;

  let parsedFrom;
  let parsedTo;

  if (from !== undefined) {
    parsedFrom =
      parseMetricDate(
        from,
        "from"
      );
  }

  if (to !== undefined) {
    parsedTo =
      parseMetricDate(
        to,
        "to"
      );
  }

  if (
    parsedFrom &&
    parsedTo &&
    parsedFrom > parsedTo
  ) {
    throw new AppError(
      "Metrics range start must be before range end.",
      400
    );
  }

  const effectiveTo =
    parsedTo ??
    new Date();

  const effectiveFrom =
    parsedFrom ??
    new Date(
      effectiveTo.getTime() -
      24 * 60 * 60 * 1000
    );

  if (
    effectiveTo.getTime() -
      effectiveFrom.getTime() >
    DOMAIN_METRIC_MAX_RANGE_MS
  ) {
    throw new AppError(
      "Metrics range cannot exceed 30 days.",
      400
    );
  }

  if (parsedFrom) {
    req.query.from =
      parsedFrom.toISOString();
  }

  if (parsedTo) {
    req.query.to =
      parsedTo.toISOString();
  }
}

/*
|--------------------------------------------------------------------------
| VALIDATE METRICS QUERY
|--------------------------------------------------------------------------
|
| Supported:
|
| interval
| from
| to
|
*/

const validateMetricsQuery = (
  req,
  res,
  next
) => {
  try {
    const {
      interval,
    } = req.query;

    const allowedQueryFields =
      new Set([
        "interval",
        "from",
        "to",
      ]);

    for (
      const field of
      Object.keys(req.query)
    ) {
      if (
        !allowedQueryFields.has(
          field
        )
      ) {
        throw new AppError(
          `Unsupported metrics query field: ${field}.`,
          400
        );
      }
    }

    if (
      interval !== undefined &&
      !DOMAIN_METRIC_INTERVAL_VALUES.includes(
        interval
      )
    ) {
      throw new AppError(
        `Metrics interval must be one of: ${DOMAIN_METRIC_INTERVAL_VALUES.join(
          ", "
        )}.`,
        400
      );
    }

    validateMetricRange(req);

    next();
  } catch (error) {
    next(error);
  }
};

/*
|--------------------------------------------------------------------------
| VALIDATE METRICS PATHS QUERY
|--------------------------------------------------------------------------
|
| Supported:
|
| interval
| from
| to
| limit
|
*/

const validateMetricsPathsQuery = (
  req,
  res,
  next
) => {
  try {
    const {
      interval,
      limit,
    } = req.query;

    const allowedQueryFields =
      new Set([
        "interval",
        "from",
        "to",
        "limit",
      ]);

    for (
      const field of
      Object.keys(req.query)
    ) {
      if (
        !allowedQueryFields.has(
          field
        )
      ) {
        throw new AppError(
          `Unsupported metrics paths query field: ${field}.`,
          400
        );
      }
    }

    if (
      interval !== undefined &&
      !DOMAIN_METRIC_INTERVAL_VALUES.includes(
        interval
      )
    ) {
      throw new AppError(
        `Metrics interval must be one of: ${DOMAIN_METRIC_INTERVAL_VALUES.join(
          ", "
        )}.`,
        400
      );
    }

    if (limit !== undefined) {
      const parsedLimit =
        Number(limit);

      if (
        !Number.isInteger(
          parsedLimit
        ) ||
        parsedLimit < 1 ||
        parsedLimit >
          DOMAIN_METRIC_MAX_TOP_PATHS_LIMIT
      ) {
        throw new AppError(
          `Metrics paths limit must be between 1 and ${DOMAIN_METRIC_MAX_TOP_PATHS_LIMIT}.`,
          400
        );
      }

      req.query.limit =
        parsedLimit;
    }

    validateMetricRange(req);

    next();
  } catch (error) {
    next(error);
  }
};

/*
|--------------------------------------------------------------------------
| DOMAIN LOG QUERY VALIDATION
|--------------------------------------------------------------------------
*/

const validateLogsQuery = (
  req,
  res,
  next
) => {
  try {
    const {
      type,
      status,
      method,
      search,
      limit,
    } = req.query;

    const allowedQueryFields =
      new Set([
        "type",
        "status",
        "method",
        "search",
        "limit",
      ]);

    for (
      const field of
      Object.keys(req.query)
    ) {
      if (
        !allowedQueryFields.has(
          field
        )
      ) {
        throw new AppError(
          `Unsupported logs query field: ${field}.`,
          400
        );
      }
    }

    if (
      type !== undefined &&
      !DOMAIN_LOG_TYPE_VALUES.includes(
        type
      )
    ) {
      throw new AppError(
        `Log type must be one of: ${DOMAIN_LOG_TYPE_VALUES.join(
          ", "
        )}.`,
        400
      );
    }

    if (
      status !== undefined
    ) {
      const normalizedStatus =
        String(status)
          .trim()
          .toLowerCase();

      const isStatusGroup =
        DOMAIN_LOG_STATUS_GROUP_VALUES.includes(
          normalizedStatus
        );

      const parsedStatus =
        Number(
          normalizedStatus
        );

      const isExactStatus =
        Number.isInteger(
          parsedStatus
        ) &&
        parsedStatus >=
          DOMAIN_LOG_STATUS_CODE.MIN &&
        parsedStatus <=
          DOMAIN_LOG_STATUS_CODE.MAX;

      if (
        !isStatusGroup &&
        !isExactStatus
      ) {
        throw new AppError(
          "Log status must be a valid HTTP status code or status group.",
          400
        );
      }

      req.query.status =
        isStatusGroup
          ? normalizedStatus
          : parsedStatus;
    }

    if (
      method !== undefined
    ) {
      const normalizedMethod =
        String(method)
          .trim()
          .toUpperCase();

      if (
        !DOMAIN_LOG_METHOD_VALUES.includes(
          normalizedMethod
        )
      ) {
        throw new AppError(
          `Log method must be one of: ${DOMAIN_LOG_METHOD_VALUES.join(
            ", "
          )}.`,
          400
        );
      }

      req.query.method =
        normalizedMethod;
    }

    if (
      search !== undefined
    ) {
      if (
        typeof search !==
          "string" ||
        !search.trim()
      ) {
        throw new AppError(
          "Log search must be a non-empty string.",
          400
        );
      }

      const normalizedSearch =
        search.trim();

      if (
        normalizedSearch.length >
        DOMAIN_LOG_LIMITS.MAX_SEARCH_LENGTH
      ) {
        throw new AppError(
          `Log search cannot exceed ${DOMAIN_LOG_LIMITS.MAX_SEARCH_LENGTH} characters.`,
          400
        );
      }

      req.query.search =
        normalizedSearch;
    }

    if (
      limit !== undefined
    ) {
      const parsedLimit =
        Number(limit);

      if (
        !Number.isInteger(
          parsedLimit
        ) ||
        parsedLimit < 1 ||
        parsedLimit >
          DOMAIN_LOG_LIMITS.MAX_LOG_LIMIT
      ) {
        throw new AppError(
          `Log limit must be between 1 and ${DOMAIN_LOG_LIMITS.MAX_LOG_LIMIT}.`,
          400
        );
      }

      req.query.limit =
        parsedLimit;
    }

    next();
  } catch (error) {
    next(error);
  }
};

/*
|--------------------------------------------------------------------------
| DOMAIN LOG TAIL QUERY VALIDATION
|--------------------------------------------------------------------------
*/

const validateLogsTailQuery = (
  req,
  res,
  next
) => {
  try {
    const {
      type,
      lines,
    } = req.query;

    const allowedQueryFields =
      new Set([
        "type",
        "lines",
      ]);

    for (
      const field of
      Object.keys(req.query)
    ) {
      if (
        !allowedQueryFields.has(
          field
        )
      ) {
        throw new AppError(
          `Unsupported log tail query field: ${field}.`,
          400
        );
      }
    }

    if (
      type !== undefined &&
      !DOMAIN_LOG_TYPE_VALUES.includes(
        type
      )
    ) {
      throw new AppError(
        `Log type must be one of: ${DOMAIN_LOG_TYPE_VALUES.join(
          ", "
        )}.`,
        400
      );
    }

    if (
      lines !== undefined
    ) {
      const parsedLines =
        Number(lines);

      if (
        !Number.isInteger(
          parsedLines
        ) ||
        parsedLines < 1 ||
        parsedLines >
          DOMAIN_LOG_LIMITS.MAX_TAIL_LINES
      ) {
        throw new AppError(
          `Log tail lines must be between 1 and ${DOMAIN_LOG_LIMITS.MAX_TAIL_LINES}.`,
          400
        );
      }

      req.query.lines =
        parsedLines;
    }

    next();
  } catch (error) {
    next(error);
  }
};

/*
|--------------------------------------------------------------------------
| DOMAIN LOG SUMMARY QUERY VALIDATION
|--------------------------------------------------------------------------
*/

const validateLogsSummaryQuery = (
  req,
  res,
  next
) => {
  try {
    if (
      Object.keys(
        req.query
      ).length > 0
    ) {
      throw new AppError(
        "Log summary does not accept query parameters.",
        400
      );
    }

    next();
  } catch (error) {
    next(error);
  }
};
export default {
  validateServerId,
  validateDomainId,
  validateCreateDomain,
  validateUpdateDomain,
  validateActivityQuery,
  validateMetricsQuery,
  validateMetricsPathsQuery,
  validateLogsQuery,
  validateLogsTailQuery,
  validateLogsSummaryQuery,
};