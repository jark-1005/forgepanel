// pipelines.constants.js

export default {
  RUN_STATUS: {
    QUEUED: "queued",
    RUNNING: "running",
    SUCCESS: "success",
    FAILED: "failed",
  },

  DEFAULT_BRANCH: "main",
  MAX_COMMANDS: 25,
  MAX_RUN_HISTORY: 50,

  // Pipeline name: letters, numbers, spaces, underscores, hyphens
  NAME_REGEX: /^[a-zA-Z0-9 _-]{1,80}$/,

  // Git branch names — conservative allow-list, no shell metacharacters
  BRANCH_REGEX: /^[a-zA-Z0-9_\/.-]{1,100}$/,

  // Deploy path on the cPanel server — no shell metacharacters, must look like a path
  DEPLOY_PATH_REGEX: /^[a-zA-Z0-9_\/.~-]{1,255}$/,

  // Basic http(s)/git remote URL allow-list
  REPO_URL_REGEX: /^(https?:\/\/|git@)[a-zA-Z0-9._\/:@-]+$/,

  EVENTS: {
    RUN_QUEUED: "pipeline:run:queued",
    RUN_STARTED: "pipeline:run:started",
    RUN_LOG: "pipeline:run:log",
    RUN_SUCCEEDED: "pipeline:run:succeeded",
    RUN_FAILED: "pipeline:run:failed",
  },
};
