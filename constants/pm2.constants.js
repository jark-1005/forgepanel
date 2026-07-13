// pm2.constants.js

export default {
  COMMANDS: {
    LIST: "pm2 jlist",
    DESCRIBE: (appName) => `pm2 describe ${appName}`,
    RESTART: (appName) => `pm2 restart ${appName}`,
    RELOAD: (appName) => `pm2 reload ${appName}`,
    START: (appName) => `pm2 start ${appName}`,
    STOP: (appName) => `pm2 stop ${appName}`,
    DELETE: (appName) => `pm2 delete ${appName}`,
    LOGS: (appName, lines) => `pm2 logs ${appName} --lines ${lines} --nostream`,
    FLUSH: (appName) => `pm2 flush ${appName}`,
    SAVE: "pm2 save",
  },

  DEFAULT_LOG_LINES: 200,
  MAX_LOG_LINES: 5000,

  // Only allow safe characters in appName since it is interpolated
  // directly into a shell command executed over SSH.
  APP_NAME_REGEX: /^[a-zA-Z0-9_-]{1,64}$/,

  EVENTS: {
    APP_STARTED: "pm2:app:started",
    APP_STOPPED: "pm2:app:stopped",
    APP_RESTARTED: "pm2:app:restarted",
    APP_RELOADED: "pm2:app:reloaded",
    APP_DELETED: "pm2:app:deleted",
    LOGS_FLUSHED: "pm2:app:logs_flushed",
    STATE_SAVED: "pm2:state:saved",
  },
};
