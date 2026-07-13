import SSH_CONSTANTS from "./ssh.constants.js";

/*
-------------------------------------------------------
GENERATE CONNECTION KEY
-------------------------------------------------------
*/

export function generateConnectionKey(server) {
  return [
    server.ipAddress,
    server.sshPort ||
      SSH_CONSTANTS.DEFAULT_PORT,
    server.username,
  ].join(":");
}

/*
-------------------------------------------------------
BUILD SSH CONFIG
-------------------------------------------------------
*/

export function buildSSHConfig(server) {
  const config = {
    host: server.ipAddress,

    port:
      server.sshPort ||
      SSH_CONSTANTS.DEFAULT_PORT,

    username: server.username,

    readyTimeout:
      SSH_CONSTANTS.READY_TIMEOUT,

    keepaliveInterval:
      SSH_CONSTANTS.KEEPALIVE_INTERVAL,

    keepaliveCountMax:
      SSH_CONSTANTS.KEEPALIVE_COUNT_MAX,
  };

  /*
  -------------------------------------------------------
  PRIVATE KEY AUTHENTICATION
  -------------------------------------------------------
  */

  if (server.authType === "privateKey") {
    if (!server.privateKey) {
      throw new Error(
        "Private SSH key is required."
      );
    }

    config.privateKey =
      server.privateKey;

    if (server.passphrase) {
      config.passphrase =
        server.passphrase;
    }

    return config;
  }

  /*
  -------------------------------------------------------
  PASSWORD AUTHENTICATION
  -------------------------------------------------------
  */

  if (server.authType === "password") {
    if (!server.password) {
      throw new Error(
        "SSH password is required."
      );
    }

    config.password =
      server.password;

    return config;
  }

  /*
  -------------------------------------------------------
  INVALID AUTH TYPE
  -------------------------------------------------------
  */

  throw new Error(
    `Unsupported SSH authentication type: ${server.authType}`
  );
}

/*
-------------------------------------------------------
SLEEP
-------------------------------------------------------
*/

export function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}