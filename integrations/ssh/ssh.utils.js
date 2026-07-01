import fs from "fs";
import SSH_CONSTANTS from "./ssh.constants.js";

export function generateConnectionKey(server) {
  return `${server.host}:${server.port || SSH_CONSTANTS.DEFAULT_PORT}:${server.username}`;
}

export function buildSSHConfig(server) {
  const config = {
    host: server.host,
    port: server.port || SSH_CONSTANTS.DEFAULT_PORT,
    username: server.username,

    readyTimeout: SSH_CONSTANTS.READY_TIMEOUT,

    keepaliveInterval:
      SSH_CONSTANTS.KEEPALIVE_INTERVAL,

    keepaliveCountMax:
      SSH_CONSTANTS.KEEPALIVE_COUNT_MAX,
  };

  if (server.authType === "privateKey") {
    config.privateKey = fs.readFileSync(
      server.privateKey
    );

    if (server.passphrase) {
      config.passphrase = server.passphrase;
    }
  } else {
    config.password = server.password;
  }

  return config;
}

export function sleep(ms) {
  return new Promise((resolve) =>
    setTimeout(resolve, ms)
  );
}