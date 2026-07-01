import { Client } from "ssh2";

import { buildSSHConfig } from "./ssh.utils.js";

class SSHClient {

  constructor(server) {

    this.server = server;

    this.client = new Client();

    this.connected = false;

  }

  async connect() {

    return new Promise((resolve, reject) => {

      this.client

        .on("ready", () => {

          this.connected = true;

          resolve(this);

        })

        .on("close", () => {

          this.connected = false;

        })

        .on("error", reject)

        .connect(buildSSHConfig(this.server));

    });

  }

  disconnect() {

    this.client.end();

    this.connected = false;

  }

  getClient() {

    return this.client;

  }

}
export default SSHClient;