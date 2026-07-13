class SSHShell {
  constructor(client) {
    this.client = client;
  }

  /*
  -------------------------------------------------------
  OPEN INTERACTIVE SHELL
  -------------------------------------------------------
  */

  async open(options = {}) {
    return new Promise((resolve, reject) => {
      let settled = false;

      const fail = (error) => {
        if (settled) {
          return;
        }

        settled = true;

        reject(error);
      };

      this.client.shell(
        options,
        (error, stream) => {
          if (error) {
            fail(error);
            return;
          }

          stream.once("error", fail);

          if (settled) {
            return;
          }

          settled = true;

          resolve(stream);
        }
      );
    });
  }
}

export default SSHShell;