import EventEmitter from "events";

class GitEvents extends EventEmitter {
  /*
  -------------------------------------------------------
  STARTED
  -------------------------------------------------------
  */

  emitStarted(data) {
    this.emit(
      "git:started",
      data
    );
  }

  /*
  -------------------------------------------------------
  STDOUT
  -------------------------------------------------------
  */

  emitStdout(data) {
    this.emit(
      "git:stdout",
      data
    );
  }

  /*
  -------------------------------------------------------
  STDERR
  -------------------------------------------------------
  */

  emitStderr(data) {
    this.emit(
      "git:stderr",
      data
    );
  }

  /*
  -------------------------------------------------------
  COMPLETED
  -------------------------------------------------------
  */

  emitCompleted(data) {
    this.emit(
      "git:completed",
      data
    );
  }

  /*
  -------------------------------------------------------
  FAILED
  -------------------------------------------------------
  */

  emitFailed(data) {
    this.emit(
      "git:failed",
      data
    );
  }
}

const gitEvents =
  new GitEvents();

gitEvents.setMaxListeners(
  100
);

export default gitEvents;