import {
  PROJECT_ENV_RECORD_TYPES,
  PROJECT_ENV_MUTATION_ACTIONS,
} from "../constants/project-env.constants.js";

import projectEnvConfig from "../config/project-env.config.js";

/* -------------------------------------------------------
 * SENSITIVE ENVIRONMENT KEY DETECTION
 * ----------------------------------------------------- */

const testEnvironmentKeyPattern = (
  pattern,
  key
) => {
  if (!(pattern instanceof RegExp)) {
    return false;
  }

  /*
   * RegExp.test() is stateful for global/sticky patterns.
   *
   * Example:
   *   /SECRET/gi
   *
   * Reusing the same RegExp instance without resetting
   * lastIndex can produce alternating true/false results.
   *
   * Environment classification must be deterministic.
   */
  pattern.lastIndex = 0;

  const matched =
    pattern.test(key);

  pattern.lastIndex = 0;

  return matched;
};

const isSensitiveEnvironmentKey = (
  key
) =>
  projectEnvConfig
    .sensitiveKeyPatterns
    .some(
      (pattern) =>
        testEnvironmentKeyPattern(
          pattern,
          key
        )
    );

/* -------------------------------------------------------
 * VALUE NORMALIZATION
 * ----------------------------------------------------- */

const removeMatchingQuotes = (
  value
) => {
  if (value.length < 2) {
    return value;
  }

  const firstCharacter =
    value[0];

  const lastCharacter =
    value[value.length - 1];

  if (
    (
      firstCharacter === '"' &&
      lastCharacter === '"'
    ) ||
    (
      firstCharacter === "'" &&
      lastCharacter === "'"
    )
  ) {
    return value.slice(
      1,
      -1
    );
  }

  return value;
};

/* -------------------------------------------------------
 * ENVIRONMENT RECORD
 * ----------------------------------------------------- */

const createEnvironmentRecord = (
  key,
  value
) => {
  const masked =
    isSensitiveEnvironmentKey(
      key
    );

  return {
    type:
      PROJECT_ENV_RECORD_TYPES
        .VARIABLE,

    key,

    value:
      masked
        ? projectEnvConfig.maskedValue
        : value,

    masked,
  };
};

/* -------------------------------------------------------
 * ENVIRONMENT LINE NORMALIZATION
 * ----------------------------------------------------- */

const normalizeEnvironmentLine = (
  rawLine
) => {
  const line =
    rawLine.trim();

  if (
    line.length === 0 ||
    line.startsWith("#")
  ) {
    return null;
  }

  const normalizedLine =
    line.startsWith("export ")
      ? line
          .slice(7)
          .trimStart()
      : line;

  const separatorIndex =
    normalizedLine.indexOf("=");

  if (separatorIndex < 1) {
    return null;
  }

  const key =
    normalizedLine
      .slice(
        0,
        separatorIndex
      )
      .trim();

  if (
    key.length === 0 ||
    key.length >
      projectEnvConfig.maxKeyLength ||
    !projectEnvConfig
      .variableKeyPattern
      .test(key)
  ) {
    /*
     * variableKeyPattern may also accidentally be
     * configured with a stateful RegExp flag.
     */
    projectEnvConfig
      .variableKeyPattern
      .lastIndex = 0;

    return null;
  }

  projectEnvConfig
    .variableKeyPattern
    .lastIndex = 0;

  const rawValue =
    normalizedLine
      .slice(
        separatorIndex + 1
      )
      .trim();

  return {
    key,

    rawValue,

    value:
      removeMatchingQuotes(
        rawValue
      ),
  };
};

/* -------------------------------------------------------
 * VARIABLE LIMIT
 * ----------------------------------------------------- */

const assertEnvironmentVariableLimit = (
  count
) => {
  if (
    count >
    projectEnvConfig.maxVariables
  ) {
    const error =
      new Error(
        "Environment variable limit exceeded."
      );

    error.code =
      "ENV_VARIABLE_LIMIT_EXCEEDED";

    throw error;
  }
};

/* -------------------------------------------------------
 * RESULT SIZE
 * ----------------------------------------------------- */

const assertEnvironmentResultSize = (
  content
) => {
  const contentSize =
    Buffer.byteLength(
      content,
      "utf8"
    );

  if (
    contentSize >
    projectEnvConfig.maxFileSizeBytes
  ) {
    const error =
      new Error(
        "Updated environment file exceeds the allowed size."
      );

    error.code =
      "ENV_RESULT_TOO_LARGE";

    throw error;
  }
};

/* -------------------------------------------------------
 * VALUE SERIALIZATION
 * ----------------------------------------------------- */

const serializeEnvironmentValue = (
  value
) => {
  if (value.length === 0) {
    return "";
  }

  return value;
};

/* -------------------------------------------------------
 * PARSE PROJECT ENVIRONMENT
 * ----------------------------------------------------- */

export const parseProjectEnvironment = (
  content
) => {
  if (typeof content !== "string") {
    throw new TypeError(
      "Environment content must be a string."
    );
  }

  const records = [];

  const lines =
    content.split(/\r?\n/);

  for (const rawLine of lines) {
    const parsedLine =
      normalizeEnvironmentLine(
        rawLine
      );

    if (!parsedLine) {
      continue;
    }

    records.push(
      createEnvironmentRecord(
        parsedLine.key,
        parsedLine.value
      )
    );

    assertEnvironmentVariableLimit(
      records.length
    );
  }

  return records;
};

/* -------------------------------------------------------
 * UPSERT ENVIRONMENT VARIABLE
 * ----------------------------------------------------- */

export const upsertProjectEnvironmentVariable = (
  content,
  key,
  value
) => {
  if (typeof content !== "string") {
    throw new TypeError(
      "Environment content must be a string."
    );
  }

  if (typeof key !== "string") {
    throw new TypeError(
      "Environment variable key must be a string."
    );
  }

  if (typeof value !== "string") {
    throw new TypeError(
      "Environment variable value must be a string."
    );
  }

  const lines =
    content.split(/\r?\n/);

  const matchingIndexes = [];

  let variableCount = 0;

  for (
    let index = 0;
    index < lines.length;
    index += 1
  ) {
    const parsedLine =
      normalizeEnvironmentLine(
        lines[index]
      );

    if (!parsedLine) {
      continue;
    }

    variableCount += 1;

    if (
      parsedLine.key === key
    ) {
      matchingIndexes.push(
        index
      );
    }
  }

  assertEnvironmentVariableLimit(
    variableCount
  );

  if (
    matchingIndexes.length > 1
  ) {
    const error =
      new Error(
        "Environment contains a duplicate variable key."
      );

    error.code =
      "ENV_DUPLICATE_KEY";

    throw error;
  }

  const serializedValue =
    serializeEnvironmentValue(
      value
    );

  let action;

  if (
    matchingIndexes.length === 1
  ) {
    const targetIndex =
      matchingIndexes[0];

    const originalLine =
      lines[targetIndex];

    const leadingWhitespace =
      originalLine.match(
        /^\s*/
      )?.[0] ?? "";

    const trimmedLine =
      originalLine.trimStart();

    const hasExportPrefix =
      trimmedLine.startsWith(
        "export "
      );

    const prefix =
      hasExportPrefix
        ? "export "
        : "";

    lines[targetIndex] =
      `${leadingWhitespace}${prefix}${key}=${serializedValue}`;

    action =
      PROJECT_ENV_MUTATION_ACTIONS
        .UPDATED;
  }
  else {
    if (
      variableCount + 1 >
      projectEnvConfig.maxVariables
    ) {
      const error =
        new Error(
          "Environment variable limit exceeded."
        );

      error.code =
        "ENV_VARIABLE_LIMIT_EXCEEDED";

      throw error;
    }

    const newLine =
      `${key}=${serializedValue}`;

    if (
      lines.length === 1 &&
      lines[0] === ""
    ) {
      lines[0] =
        newLine;
    }
    else {
      if (
        lines[
          lines.length - 1
        ] !== ""
      ) {
        lines.push("");
      }

      lines.push(
        newLine
      );
    }

    action =
      PROJECT_ENV_MUTATION_ACTIONS
        .CREATED;
  }

  const updatedContent =
    lines.join("\n");

  assertEnvironmentResultSize(
    updatedContent
  );

  return {
    content:
      updatedContent,

    action,

    record:
      createEnvironmentRecord(
        key,
        value
      ),
  };
};

/* -------------------------------------------------------
 * DELETE ENVIRONMENT VARIABLE
 * ----------------------------------------------------- */

export const deleteProjectEnvironmentVariable = (
  content,
  key
) => {
  if (typeof content !== "string") {
    throw new TypeError(
      "Environment content must be a string."
    );
  }

  if (typeof key !== "string") {
    throw new TypeError(
      "Environment variable key must be a string."
    );
  }

  const lines =
    content.split(/\r?\n/);

  const matchingIndexes = [];

  let variableCount = 0;

  let targetRecord = null;

  for (
    let index = 0;
    index < lines.length;
    index += 1
  ) {
    const parsedLine =
      normalizeEnvironmentLine(
        lines[index]
      );

    if (!parsedLine) {
      continue;
    }

    variableCount += 1;

    if (
      parsedLine.key === key
    ) {
      matchingIndexes.push(
        index
      );

      targetRecord =
        createEnvironmentRecord(
          parsedLine.key,
          parsedLine.value
        );
    }
  }

  assertEnvironmentVariableLimit(
    variableCount
  );

  if (
    matchingIndexes.length > 1
  ) {
    const error =
      new Error(
        "Environment contains a duplicate variable key."
      );

    error.code =
      "ENV_DUPLICATE_KEY";

    throw error;
  }

  if (
    matchingIndexes.length === 0
  ) {
    const error =
      new Error(
        "Environment variable was not found."
      );

    error.code =
      "ENV_VARIABLE_NOT_FOUND";

    throw error;
  }

  const targetIndex =
    matchingIndexes[0];

  lines.splice(
    targetIndex,
    1
  );

  const updatedContent =
    lines.join("\n");

  assertEnvironmentResultSize(
    updatedContent
  );

  return {
    content:
      updatedContent,

    action:
      PROJECT_ENV_MUTATION_ACTIONS
        .DELETED,

    record:
      targetRecord,
  };
};

/* -------------------------------------------------------
 * EXPORTS
 * ----------------------------------------------------- */

export {
  isSensitiveEnvironmentKey,
};