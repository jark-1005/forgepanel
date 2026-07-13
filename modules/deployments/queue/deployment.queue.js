import deploymentQueueJob from "./deployment-queue-job.js";

/* -------------------------------------------------------
 * DEPLOYMENT QUEUE
 * ----------------------------------------------------- */

class DeploymentQueue {
  constructor() {
    this.queue = [];

    this.runningProjects =
      new Set();

    this.runningDeployments =
      new Set();

    this.runningQueueJobs =
      new Set();

    this.knownIdempotencyKeys =
      new Set();

    this.processing =
      false;
  }

  /*
  -------------------------------------------------------
  ADD JOB
  -------------------------------------------------------
  */

  add(job) {
    const normalizedJob =
      deploymentQueueJob.create(
        job
      );

    const deploymentId =
      normalizedJob.deploymentId;

    const queueJobId =
      normalizedJob.queueJobId;

    const idempotencyKey =
      normalizedJob.idempotencyKey;

    const deploymentExists =
      this.queue.some(
        (queuedJob) =>
          queuedJob.deploymentId ===
          deploymentId
      ) ||
      this.runningDeployments.has(
        deploymentId
      );

    if (
      deploymentExists
    ) {
      throw new Error(
        "Deployment is already queued or running."
      );
    }

    const queueJobExists =
      this.queue.some(
        (queuedJob) =>
          queuedJob.queueJobId ===
          queueJobId
      ) ||
      this.runningQueueJobs.has(
        queueJobId
      );

    if (
      queueJobExists
    ) {
      throw new Error(
        "Deployment queue job is already queued or running."
      );
    }

    if (
      this.knownIdempotencyKeys.has(
        idempotencyKey
      )
    ) {
      throw new Error(
        "Deployment queue idempotency key already exists."
      );
    }

    this.queue.push(
      normalizedJob
    );

    this.knownIdempotencyKeys.add(
      idempotencyKey
    );

    setTimeout(
      () => {
        this.process();
      },
      500
    );

    return normalizedJob;
  }

  /*
  -------------------------------------------------------
  PROCESS QUEUE
  -------------------------------------------------------
  */

  async process() {
    if (
      this.processing
    ) {
      return;
    }

    this.processing =
      true;

    try {
      while (
        this.queue.length >
        0
      ) {
       const index =
  this.queue.findIndex(
    (job) =>
      !this.runningProjects.has(
        job.projectId
      )
  );

        if (
          index ===
          -1
        ) {
          break;
        }

        const job =
          this.queue.splice(
            index,
            1
          )[0];

        this.runningProjects.add(
          job.projectId
        );

        this.runningDeployments.add(
          job.deploymentId
        );

        this.runningQueueJobs.add(
          job.queueJobId
        );

        this.executeJob(
          job
        );
      }
    } finally {
      this.processing =
        false;
    }
  }

  /*
  -------------------------------------------------------
  EXECUTE JOB
  -------------------------------------------------------
  */

  async executeJob(job) {
    const startedAt =
      new Date();

    const queueWaitDuration =
      Math.max(
        0,
        startedAt.getTime() -
          job.queuedAt.getTime()
      );

    try {
      await job.handler({
        queueJobId:
          job.queueJobId,

        idempotencyKey:
          job.idempotencyKey,

        operation:
          job.operation,

        queuedAt:
          job.queuedAt,

        queueStartedAt:
          startedAt,

        queueWaitDuration,
      });
    } catch (error) {
      console.error(
        `Deployment queue job ${job.queueJobId} for deployment ${job.deploymentId} failed:`,
        error
      );
    } finally {
      this.runningProjects.delete(
        job.projectId
      );

      this.runningDeployments.delete(
        job.deploymentId
      );

      this.runningQueueJobs.delete(
        job.queueJobId
      );

      this.knownIdempotencyKeys.delete(
        job.idempotencyKey
      );

      setImmediate(
        () => {
          this.process();
        }
      );
    }
  }

  /*
  -------------------------------------------------------
  CANCEL QUEUED DEPLOYMENT
  -------------------------------------------------------
  */

  cancel(deploymentId) {
    const normalizedDeploymentId =
      deploymentId.toString();

    if (
      this.runningDeployments.has(
        normalizedDeploymentId
      )
    ) {
      return {
        success:
          false,

        reason:
          "running",
      };
    }

    const index =
      this.queue.findIndex(
        (job) =>
          job.deploymentId ===
          normalizedDeploymentId
      );

    if (
      index ===
      -1
    ) {
      return {
        success:
          false,

        reason:
          "not-found",
      };
    }

    const [
      cancelledJob,
    ] =
      this.queue.splice(
        index,
        1
      );

    this.knownIdempotencyKeys.delete(
      cancelledJob.idempotencyKey
    );

    return {
      success:
        true,

      reason:
        "cancelled",

      queueJobId:
        cancelledJob.queueJobId,

      idempotencyKey:
        cancelledJob.idempotencyKey,
    };
  }

  /*
  -------------------------------------------------------
  CHECK QUEUED DEPLOYMENT
  -------------------------------------------------------
  */

  isQueued(deploymentId) {
    const normalizedDeploymentId =
      deploymentId.toString();

    return this.queue.some(
      (job) =>
        job.deploymentId ===
        normalizedDeploymentId
    );
  }

  /*
  -------------------------------------------------------
  CHECK RUNNING DEPLOYMENT
  -------------------------------------------------------
  */

  isRunning(deploymentId) {
    return this.runningDeployments.has(
      deploymentId.toString()
    );
  }

  /*
  -------------------------------------------------------
  CHECK PROJECT RUNNING
  -------------------------------------------------------
  */

  isProjectRunning(projectId) {
    return this.runningProjects.has(
      projectId.toString()
    );
  }

  /*
  -------------------------------------------------------
  CHECK QUEUE JOB
  -------------------------------------------------------
  */

  hasQueueJob(queueJobId) {
    const normalizedQueueJobId =
      queueJobId.toString();

    return (
      this.queue.some(
        (job) =>
          job.queueJobId ===
          normalizedQueueJobId
      ) ||
      this.runningQueueJobs.has(
        normalizedQueueJobId
      )
    );
  }

  /*
  -------------------------------------------------------
  CHECK IDEMPOTENCY KEY
  -------------------------------------------------------
  */

  hasIdempotencyKey(
    idempotencyKey
  ) {
    return this.knownIdempotencyKeys.has(
      idempotencyKey.toString()
    );
  }

  /*
  -------------------------------------------------------
  FIND QUEUED JOB
  -------------------------------------------------------
  */

  findQueuedJob(
    deploymentId
  ) {
    const normalizedDeploymentId =
      deploymentId.toString();

    return (
      this.queue.find(
        (job) =>
          job.deploymentId ===
          normalizedDeploymentId
      ) ||
      null
    );
  }

  /*
  -------------------------------------------------------
  GET PROJECT QUEUED JOBS
  -------------------------------------------------------
  */

  getProjectQueuedJobs(
    projectId
  ) {
    const normalizedProjectId =
      projectId.toString();

    return this.queue.filter(
      (job) =>
        job.projectId ===
        normalizedProjectId
    );
  }

  /*
  -------------------------------------------------------
  REMOVE QUEUED JOB
  -------------------------------------------------------
  */

  removeQueuedJob(
    deploymentId
  ) {
    const normalizedDeploymentId =
      deploymentId.toString();

    const index =
      this.queue.findIndex(
        (job) =>
          job.deploymentId ===
          normalizedDeploymentId
      );

    if (
      index ===
      -1
    ) {
      return null;
    }

    const [
      removedJob,
    ] =
      this.queue.splice(
        index,
        1
      );

    this.knownIdempotencyKeys.delete(
      removedJob.idempotencyKey
    );

    return removedJob;
  }

  /*
  -------------------------------------------------------
  CLEAR QUEUED JOBS
  -------------------------------------------------------
  */

  clearQueuedJobs() {
    const removedJobs = [
      ...this.queue,
    ];

    for (
      const job of
      removedJobs
    ) {
      this.knownIdempotencyKeys.delete(
        job.idempotencyKey
      );
    }

    this.queue = [];

    return removedJobs;
  }

  /*
  -------------------------------------------------------
  STATS
  -------------------------------------------------------
  */

  getStats() {
    return {
      queued:
        this.queue.length,

      running:
        this.runningDeployments.size,

      runningProjects: [
        ...this.runningProjects,
      ],

      runningDeployments: [
        ...this.runningDeployments,
      ],

      runningQueueJobs: [
        ...this.runningQueueJobs,
      ],

      queuedDeployments:
        this.queue.map(
          (job) =>
            job.deploymentId
        ),

      queuedJobs:
        this.queue.map(
          (job) => ({
            deploymentId:
              job.deploymentId,

            projectId:
              job.projectId,

            serverId:
              job.serverId,

            operation:
              job.operation,

            queueJobId:
              job.queueJobId,

            idempotencyKey:
              job.idempotencyKey,

            queuedAt:
              job.queuedAt,
          })
        ),

      knownIdempotencyKeys: [
        ...this.knownIdempotencyKeys,
      ],
    };
  }
}

export {
  DeploymentQueue,
};

export default new DeploymentQueue();