// backend/modules/domains/parsers/domain-error-log.parser.js

const ERROR_LOG_PATTERN =
  /^(\d{4}\/\d{2}\/\d{2}\s+\d{2}:\d{2}:\d{2})\s+\[([^\]]+)\]\s+\d+#\d+:\s+\*\d+\s+(.*)$/;

const REQUEST_PATTERN =
  /request:\s*"([A-Z]+)\s+(\S+)(?:\s+HTTP\/[\d.]+)?"/i;

const CLIENT_PATTERN = /client:\s*([^,\s]+)/i;

const SERVER_PATTERN = /server:\s*([^,\s]+)/i;

const UPSTREAM_PATTERN = /upstream:\s*"([^"]+)"/i;

const HOST_PATTERN = /host:\s*"([^"]+)"/i;

const REFERRER_PATTERN = /referrer:\s*"([^"]+)"/i;

const NGINX_CONTEXT_PATTERN =
  /,\s*(?:client|server|request|upstream|host|referrer):/i;

const toIsoTimestamp = (value) => {
  if (typeof value !== "string") {
    return null;
  }

  const normalizedValue = value.replace(
    /^(\d{4})\/(\d{2})\/(\d{2})\s+/,
    "$1-$2-$3T"
  );

  const date = new Date(`${normalizedValue}Z`);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
};

const extractMatchValue = (content, pattern) => {
  const match = content.match(pattern);

  return match?.[1] || null;
};

const extractRequest = (content) => {
  const match = content.match(REQUEST_PATTERN);

  if (!match) {
    return {
      method: null,
      path: null,
    };
  }

  return {
    method: match[1].toUpperCase(),
    path: match[2],
  };
};

const extractMessage = (content) => {
  const contextMatch = content.match(NGINX_CONTEXT_PATTERN);

  if (!contextMatch || contextMatch.index === undefined) {
    return content.trim() || null;
  }

  return content.slice(0, contextMatch.index).trim() || null;
};

export const parseDomainErrorLogLine = (line) => {
  if (typeof line !== "string") {
    return null;
  }

  const normalizedLine = line.trim();

  if (!normalizedLine) {
    return null;
  }

  const match = normalizedLine.match(ERROR_LOG_PATTERN);

  if (!match) {
    return null;
  }

  const [, rawTimestamp, rawLevel, content] = match;

  const timestamp = toIsoTimestamp(rawTimestamp);

  if (!timestamp) {
    return null;
  }

  const { method, path } = extractRequest(content);

  return {
    timestamp,
    type: "error",
    level: rawLevel.toLowerCase(),
    message: extractMessage(content),
    method,
    path,
    client: extractMatchValue(content, CLIENT_PATTERN),
    domain: extractMatchValue(content, SERVER_PATTERN),
    upstream: extractMatchValue(content, UPSTREAM_PATTERN),
    host: extractMatchValue(content, HOST_PATTERN),
    referrer: extractMatchValue(content, REFERRER_PATTERN),
  };
};

export const parseDomainErrorLogs = (content) => {
  if (typeof content !== "string" || !content.trim()) {
    return [];
  }

  return content
    .split(/\r?\n/)
    .map(parseDomainErrorLogLine)
    .filter(Boolean);
};