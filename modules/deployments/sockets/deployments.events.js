import { EventEmitter } from "events";

class DeploymentEvents extends EventEmitter {
  constructor() {
    super();

    this.setMaxListeners(
      0
    );
  }

  /*
  -------------------------------------------------------
  LOG EVENT
  -------------------------------------------------------
  */

  emitLog(log) {
    this.emit(
      "deployment:log",
      log
    );
  }

  /*
  -------------------------------------------------------
  STATUS EVENT
  -------------------------------------------------------
  */

  emitStatus(data) {
    this.emit(
      "deployment:status",
      data
    );
  }
}

export default new DeploymentEvents();