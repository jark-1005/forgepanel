import { Client } from "ssh2";

import { buildSSHConfig } from "./ssh.utils.js";
import SSHExecutor from "./ssh.executor.js";
import SSHShell from "./ssh.shell.js";
import SSHSFTP from "./ssh.sftp.js";
import SSHHealth from "./ssh.health.js";
import SSHMetrics from "./ssh.metrics.js";

class SSHClient {
  constructor(server) {
    this.server = server;

    this.client = new Client();

    this.connected = false;

    this.executor = null;
    this.shellService = null;
    this.sftpService = null;
  }

  async connect() {
    return new Promise((resolve, reject) => {
      this.client
        .on("ready", () => {
          this.connected = true;

          this.executor = new SSHExecutor(this.client);
          this.shellService = new SSHShell(this.client);

          // FIX: SFTPService needs an actual SFTP session
          // (from client.sftp()), not the raw ssh2 Client.
          // The raw client doesn't have .fastPut/.readdir/etc,
          // so upload()/download()/list() were throwing before.
          this.client.sftp((err, sftp) => {
            if (err) {
              return reject(err);
            }

            this.sftpService = new SSHSFTP(sftp);

            resolve(this);
          });
        })

        .on("close", () => {
          this.connected = false;
        })

        .on("error", reject)

        .connect(buildSSHConfig(this.server));
    });
  }

  async exec(command) {
    return this.executor.execute(command);
  }

  async execMany(commands) {
    return this.executor.executeMany(commands);
  }

  async shell() {
    return this.shellService.open();
  }

  async execStream(command, handlers) {
    return this.executor.executeStream(
      command,
      handlers
    );
  }
async openStream(command, handlers) {
  return this.executor.openStream(
    command,
    handlers
  );
}
async upload(
  local,
  remote,
  onProgress = () => {}
) {
  this.ensureConnected();

  return this.sftpService.upload(
    local,
    remote,
    onProgress
  );
}

async download(
  remote,
  local,
  onProgress = () => {}
) {
  this.ensureConnected();

  return this.sftpService.download(
    remote,
    local,
    onProgress
  );
}
  async health() {
    // FIX: pass a wrapper object ({ client: this }) so ssh.health.js's
    // `connection.client.getClient()` call resolves correctly.
    // Previously this passed the raw ssh2 Client directly, which has
    // no .getClient() method and threw.
    return SSHHealth.check({ client: this });
  }

  async metrics() {
    return SSHMetrics.collect(this.client);
  }

  // FIX: added so ssh.health.js and ssh.pool.js can retrieve the
  // underlying ssh2 Client through a stable interface instead of
  // reaching into a `.client` property that didn't previously exist
  // on this class in the way callers expected.
  getClient() {
    return this.client;
  }

  disconnect() {
  if (!this.client) {
    return;
  }

  try {
    if (this.sftpService) {
      this.sftpService.close();
    }

    this.client.end();
  } finally {
    this.connected = false;

    this.executor = null;
    this.shellService = null;
    this.sftpService = null;
  }
}
}

export default SSHClient;