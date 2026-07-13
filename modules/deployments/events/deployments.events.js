import { EventEmitter } from "events";

class DeploymentEvents extends EventEmitter {
  /*
  -------------------------------------------------------
  EMIT LOG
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
  EMIT STATUS
  -------------------------------------------------------
  */

  emitStatus(data) {
    this.emit(
      "deployment:status",
      data
    );
  }
}

const deploymentEvents =
  new DeploymentEvents();

deploymentEvents.setMaxListeners(
  100
);

export default deploymentEvents;