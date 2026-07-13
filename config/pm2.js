const pm2Config = {
  reconnectTries: 5,

  reconnectDelay: 1000,

  startupTimeout: 30000,

  defaultRestartDelay: 2000,

  maxMemoryRestart: "512M",

  defaultInstances: 1,

  watch: false,

  autorestart: true,

  env: {
    NODE_ENV: "production",
  },
};

export default pm2Config;