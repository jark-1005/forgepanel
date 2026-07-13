const GIT_CONSTANTS = {
  DEFAULT_BRANCH:
    "main",

  DEFAULT_REMOTE:
    "origin",

  COMMAND_TIMEOUT:
    5 * 60 * 1000,

  CLONE_TIMEOUT:
    15 * 60 * 1000,

  MAX_COMMIT_HISTORY:
    100,

  MAX_BRANCHES:
    500,

  PROVIDERS: [
    "github",
    "gitlab",
    "bitbucket",
    "custom",
  ],

  AUTH_TYPES: [
    "none",
    "token",
    "username-password",
    "ssh",
  ],
};

export default GIT_CONSTANTS;