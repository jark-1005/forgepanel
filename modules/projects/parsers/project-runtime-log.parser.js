const PM2_TIMESTAMP_PATTERN =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z?)\s+(.*)$/;

const STANDARD_TIMESTAMP_PATTERN =
  /^\[?(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z?)\]?\s*(.*)$/;

const parseTimestamp = (value) => {
  if (!value) {
    return null;
  }

  const normalizedValue = value.includes(" ")
    ? value.replace(" ", "T")
    : value;

  const timestamp = new Date(normalizedValue);

  if (Number.isNaN(timestamp.getTime())) {
    return null;
  }

  return timestamp.toISOString();
};

const parseLine = (line, type) => {
  const normalizedLine = String(line ?? "").trim();

  if (!normalizedLine) {
    return null;
  }

  let message = normalizedLine;
  let timestamp = null;

  const pm2Match = normalizedLine.match(PM2_TIMESTAMP_PATTERN);

  if (pm2Match) {
    timestamp = parseTimestamp(pm2Match[1]);
    message = pm2Match[2]?.trim() || normalizedLine;
  } else {
    const standardMatch = normalizedLine.match(
      STANDARD_TIMESTAMP_PATTERN,
    );

    if (standardMatch) {
      timestamp = parseTimestamp(standardMatch[1]);
      message = standardMatch[2]?.trim() || normalizedLine;
    }
  }

  return {
    type,
    message,
    timestamp,
  };
};

export const parseRuntimeLogOutput = (output, type) => {
  if (!output) {
    return [];
  }

  return String(output)
    .split(/\r?\n/)
    .map((line) => parseLine(line, type))
    .filter(Boolean);
};

export const sortRuntimeLogRecords = (records = []) => {
  return [...records].sort((left, right) => {
    if (!left.timestamp && !right.timestamp) {
      return 0;
    }

    if (!left.timestamp) {
      return 1;
    }

    if (!right.timestamp) {
      return -1;
    }

    return (
      new Date(right.timestamp).getTime() -
      new Date(left.timestamp).getTime()
    );
  });
};

export default {
  parseRuntimeLogOutput,
  sortRuntimeLogRecords,
};