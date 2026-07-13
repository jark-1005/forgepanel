import WEBHOOK_CONSTANTS from "../constants/webhooks.constants.js";

export function detectWebhookProvider(
  headers
) {
  if (
    headers[
      WEBHOOK_CONSTANTS
        .HEADERS
        .GITHUB_EVENT
    ]
  ) {
    return WEBHOOK_CONSTANTS
      .PROVIDERS
      .GITHUB;
  }

  if (
    headers[
      WEBHOOK_CONSTANTS
        .HEADERS
        .GITLAB_EVENT
    ]
  ) {
    return WEBHOOK_CONSTANTS
      .PROVIDERS
      .GITLAB;
  }

  if (
    headers[
      WEBHOOK_CONSTANTS
        .HEADERS
        .BITBUCKET_EVENT
    ]
  ) {
    return WEBHOOK_CONSTANTS
      .PROVIDERS
      .BITBUCKET;
  }

  return null;
}

/*
-------------------------------------------------------
NORMALIZE REPOSITORY
-------------------------------------------------------
*/

export function normalizeRepository(
  repository = ""
) {
  return repository
    .trim()
    .toLowerCase()
    .replace(
      /^git@([^:]+):/,
      "https://$1/"
    )
    .replace(
      /\.git$/,
      ""
    )
    .replace(
      /\/$/,
      ""
    );
}

/*
-------------------------------------------------------
NORMALIZE BRANCH
-------------------------------------------------------
*/

export function normalizeBranch(
  branch = ""
) {
  return branch
    .replace(
      /^refs\/heads\//,
      ""
    )
    .trim();
}

/*
-------------------------------------------------------
SAFE STRING
-------------------------------------------------------
*/

export function safeString(
  value
) {
  if (
    typeof value !==
    "string"
  ) {
    return "";
  }

  return value.trim();
}