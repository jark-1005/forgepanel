import AppError from "../../../utils/AppError.js";

/*
-------------------------------------------------------
SHELL ARGUMENT ESCAPE
-------------------------------------------------------
*/

export function shellEscape(
  value
) {
  if (
    value === undefined ||
    value === null
  ) {
    return "''";
  }

  return `'${String(value).replace(
    /'/g,
    `'\\''`
  )}'`;
}

/*
-------------------------------------------------------
VALIDATE BRANCH NAME
-------------------------------------------------------
*/

export function validateBranchName(
  branch
) {
  const value =
    String(branch || "").trim();

  if (!value) {
    throw new AppError(
      "Git branch is required.",
      400
    );
  }

  if (
    value.length > 255
  ) {
    throw new AppError(
      "Git branch name is too long.",
      400
    );
  }

  /*
  Git ref safety rules.

  Reject:
  spaces
  ..
  ~
  ^
  :
  ?
  *
  [
  backslash
  control characters
  */

  if (
    /[\s~^:?*[\]\\\x00-\x1F\x7F]/.test(
      value
    )
  ) {
    throw new AppError(
      "Invalid Git branch name.",
      400
    );
  }

  if (
    value.includes("..") ||
    value.includes("@{") ||
    value.startsWith("/") ||
    value.endsWith("/") ||
    value.endsWith(".") ||
    value.endsWith(".lock") ||
    value.includes("//")
  ) {
    throw new AppError(
      "Invalid Git branch name.",
      400
    );
  }

  return value;
}

/*
-------------------------------------------------------
VALIDATE COMMIT HASH
-------------------------------------------------------
*/

export function validateCommitHash(
  commitHash
) {
  const value =
    String(
      commitHash || ""
    ).trim();

  if (
    !/^[a-fA-F0-9]{7,64}$/.test(
      value
    )
  ) {
    throw new AppError(
      "Invalid Git commit hash.",
      400
    );
  }

  return value;
}

/*
-------------------------------------------------------
VALIDATE REPOSITORY URL
-------------------------------------------------------
*/

export function validateRepositoryUrl(
  repository
) {
  const value =
    String(
      repository || ""
    ).trim();

  if (!value) {
    throw new AppError(
      "Git repository is required.",
      400
    );
  }

  if (
    value.length > 2048
  ) {
    throw new AppError(
      "Git repository URL is too long.",
      400
    );
  }

  const httpsRepository =
    /^https:\/\/[^/\s]+\/.+$/i.test(
      value
    );

  const sshRepository =
    /^git@[^:\s]+:.+$/i.test(
      value
    );

  const sshUrlRepository =
    /^ssh:\/\/.+$/i.test(
      value
    );

  if (
    !httpsRepository &&
    !sshRepository &&
    !sshUrlRepository
  ) {
    throw new AppError(
      "Unsupported Git repository URL.",
      400
    );
  }

  return value;
}

/*
-------------------------------------------------------
NORMALIZE REPOSITORY
-------------------------------------------------------
*/

export function normalizeRepository(
  repository
) {
  return validateRepositoryUrl(
    repository
  ).replace(
    /\/+$/,
    ""
  );
}

/*
-------------------------------------------------------
DETECT PROVIDER
-------------------------------------------------------
*/

export function detectGitProvider(
  repository
) {
  const value =
    String(
      repository || ""
    ).toLowerCase();

  if (
    value.includes(
      "github.com"
    )
  ) {
    return "github";
  }

  if (
    value.includes(
      "gitlab.com"
    )
  ) {
    return "gitlab";
  }

  if (
    value.includes(
      "bitbucket.org"
    )
  ) {
    return "bitbucket";
  }

  return "custom";
}

/*
-------------------------------------------------------
MASK REPOSITORY CREDENTIALS
-------------------------------------------------------
*/

export function maskRepositoryUrl(
  repository
) {
  const value =
    String(
      repository || ""
    );

  try {
    const url =
      new URL(value);

    if (
      url.username ||
      url.password
    ) {
      url.username =
        "***";

      url.password =
        "***";
    }

    return url.toString();
  } catch {
    return value;
  }
}