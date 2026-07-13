/* -------------------------------------------------------
 * RUNTIME CONTEXT
 * ----------------------------------------------------- */

class RuntimeContext {
  constructor({
    project,
    server,
    deployment = null,
    runtime = null,
    process = null,
    metadata = {},
  } = {}) {
    this.project = project ?? null;

    this.server = server ?? null;

    this.deployment =
      deployment ?? null;

    this.runtime =
      runtime ?? {};

    this.process =
      process ?? {};

    this.metadata =
      Object.freeze({
        ...metadata,
      });

    Object.freeze(
      this.runtime
    );

    Object.freeze(
      this.process
    );

    Object.freeze(this);
  }

  /* -------------------------------------------------------
   * PROJECT
   * ----------------------------------------------------- */

  getProject() {
    return this.project;
  }

  /* -------------------------------------------------------
   * SERVER
   * ----------------------------------------------------- */

  getServer() {
    return this.server;
  }

  /* -------------------------------------------------------
   * DEPLOYMENT
   * ----------------------------------------------------- */

  getDeployment() {
    return this.deployment;
  }

  /* -------------------------------------------------------
   * RUNTIME
   * ----------------------------------------------------- */

  getRuntime() {
    return this.runtime;
  }

  getRuntimeType() {
    return (
      this.runtime.type ??
      null
    );
  }

  getRuntimeVersion() {
    return (
      this.runtime.version ??
      null
    );
  }

  /* -------------------------------------------------------
   * PROCESS
   * ----------------------------------------------------- */

  getProcess() {
    return this.process;
  }

  getProcessName() {
    return (
      this.process.name ??
      null
    );
  }

  getProcessManager() {
    return (
      this.process.manager ??
      null
    );
  }

  getPort() {
    return (
      this.process.port ??
      null
    );
  }

  /* -------------------------------------------------------
   * DIRECTORIES
   * ----------------------------------------------------- */

  getWorkingDirectory() {
    return (
      this.process
        .workingDirectory ??
      null
    );
  }

  getPublishDirectory() {
    return (
      this.process
        .publishDirectory ??
      null
    );
  }

  /* -------------------------------------------------------
   * METADATA
   * ----------------------------------------------------- */

  getMetadata() {
    return this.metadata;
  }

  get(key) {
    return this.metadata[key];
  }

  has(key) {
    return Object.prototype.hasOwnProperty.call(
      this.metadata,
      key
    );
  }

  /* -------------------------------------------------------
   * SERIALIZATION
   * ----------------------------------------------------- */

  toJSON() {
    return {
      project:
        this.project,

      server:
        this.server,

      deployment:
        this.deployment,

      runtime:
        this.runtime,

      process:
        this.process,

      metadata:
        this.metadata,
    };
  }
}

export {
  RuntimeContext,
};

export default RuntimeContext;