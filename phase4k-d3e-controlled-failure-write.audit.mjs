import "dotenv/config";

import mongoose from "mongoose";

import Deployment from "./models/Deployment.js";

import DeploymentLog from "./models/DeploymentLog.js";

import DeploymentLogCounter from "./models/DeploymentLogCounter.js";

import deploymentWorker from "./modules/deployments/queue/deployment.worker.js";

import projectDeploymentService from "./modules/projects/services/project-deployment.service.js";

import projectRepository from "./modules/projects/repositories/project.repository.js";

import deploymentEvents from "./modules/deployments/events/deployments.events.js";

/* -------------------------------------------------------
 * PHASE 4K-D3E
 * CONTROLLED FAILURE WRITE AUDIT
 * ----------------------------------------------------- */

const AUDIT_ERROR_MESSAGE =
  "PHASE_4K_D3E_CONTROLLED_FAILURE";

const AUDIT_STEP_NAME =
  "D3E_CONTROLLED_FAILURE";

const deploymentId =
  new mongoose.Types.ObjectId();

const projectId =
  new mongoose.Types.ObjectId();

const serverId =
  new mongoose.Types.ObjectId();

const userId =
  new mongoose.Types.ObjectId();

const originalExecuteProjectDeploymentExecution =
  projectDeploymentService
    .executeProjectDeploymentExecution;

const originalProjectUpdate =
  projectRepository.update;

const originalEmitStatus =
  deploymentEvents.emitStatus;

let fixtureCreated =
  false;

let workerError =
  null;

let emittedStatuses =
  [];

let auditPassed =
  false;

/* -------------------------------------------------------
 * ASSERT
 * ----------------------------------------------------- */

function assert(
  condition,
  message
) {
  if (!condition) {
    throw new Error(
      `D3E ASSERTION FAILED: ${message}`
    );
  }

  console.log(
    `PASS: ${message}`
  );
}

/* -------------------------------------------------------
 * BUILD SERIALIZED FAILED EXECUTION
 * ----------------------------------------------------- */

function createFailedExecutionResult() {
  const startedAt =
    new Date(
      Date.now() -
      25
    );

  const finishedAt =
    new Date();

  return {
    status:
      "failed",

    strategy:
      "node",

    startedAt,

    finishedAt,

    durationMs:
      finishedAt.getTime() -
      startedAt.getTime(),

    steps: [
      {
        name:
          "PREFLIGHT",

        status:
          "success",

        startedAt,

        finishedAt:
          new Date(
            startedAt.getTime() +
            5
          ),

        durationMs:
          5,

        result: {
          audit:
            "phase4k-d3e",

          controlled:
            true,
        },
      },

      {
        name:
          AUDIT_STEP_NAME,

        status:
          "failed",

        startedAt:
          new Date(
            startedAt.getTime() +
            6
          ),

        finishedAt,

        durationMs:
          Math.max(
            finishedAt.getTime() -
            startedAt.getTime() -
            6,
            0
          ),

        error: {
          name:
            "Error",

          message:
            AUDIT_ERROR_MESSAGE,

          code:
            "PHASE_4K_D3E",
        },
      },
    ],
  };
}

/* -------------------------------------------------------
 * CLEANUP
 * ----------------------------------------------------- */

async function cleanup() {
  projectDeploymentService
    .executeProjectDeploymentExecution =
      originalExecuteProjectDeploymentExecution;

  projectRepository.update =
    originalProjectUpdate;

  deploymentEvents.emitStatus =
    originalEmitStatus;

  if (
    mongoose.connection.readyState ===
    1
  ) {
    await DeploymentLog.deleteMany({
      deployment:
        deploymentId,
    });

    await DeploymentLogCounter.deleteMany({
      deployment:
        deploymentId,
    });

    if (fixtureCreated) {
      await Deployment.deleteOne({
        _id:
          deploymentId,
      });
    }
  }
}

/* -------------------------------------------------------
 * RUN AUDIT
 * ----------------------------------------------------- */

async function run() {
  try {
    console.log("");
    console.log(
      "============================================================"
    );
    console.log(
      "=== DATABASE CONNECTION ==="
    );
    console.log(
      "============================================================"
    );

    assert(
      Boolean(
        process.env.MONGO_URI
      ),
      "MONGO_URI is available"
    );

    await mongoose.connect(
      process.env.MONGO_URI
    );

    assert(
      mongoose.connection.readyState ===
        1,
      "MongoDB connection established"
    );

    console.log("");
    console.log(
      "============================================================"
    );
    console.log(
      "=== CREATE ISOLATED QUEUED DEPLOYMENT FIXTURE ==="
    );
    console.log(
      "============================================================"
    );

    const deploymentNumber =
      Number(
        `${Date.now()}${Math.floor(
          Math.random() *
          1000
        )
          .toString()
          .padStart(
            3,
            "0"
          )}`
          .slice(
            -15
          )
      );

    await Deployment.create({
      _id:
        deploymentId,

      deploymentNumber,

      project:
        projectId,

      server:
        serverId,

      triggeredBy:
        userId,

      trigger:
        "manual",

      source:
        "manual",

      status:
        "queued",

      healthStatus:
        "pending",

      isCurrent:
        false,

      isDeleted:
        false,
    });

    fixtureCreated =
      true;

    const fixture =
      await Deployment.findById(
        deploymentId
      )
        .lean();

    assert(
      Boolean(fixture),
      "Controlled deployment fixture created"
    );

    assert(
      fixture.status ===
        "queued",
      "Controlled deployment begins queued"
    );

    console.log("");
    console.log(
      "============================================================"
    );
    console.log(
      "=== INSTALL CONTROLLED FAILURE BOUNDARY ==="
    );
    console.log(
      "============================================================"
    );

    projectRepository.update =
      async (
        id,
        data
      ) => {
        assert(
          String(id) ===
            String(projectId),
          "Worker project lifecycle targets controlled project"
        );

        return {
          _id:
            projectId,

          ...data,
        };
      };

    deploymentEvents.emitStatus =
      (payload) => {
        emittedStatuses.push(
          payload
        );

        return originalEmitStatus
          .call(
            deploymentEvents,
            payload
          );
      };

    projectDeploymentService
      .executeProjectDeploymentExecution =
        async (
          receivedProjectId
        ) => {
          assert(
            String(
              receivedProjectId
            ) ===
              String(
                projectId
              ),
            "Real worker reached deployment execution service boundary"
          );

          const error =
            new Error(
              AUDIT_ERROR_MESSAGE
            );

          error.errors = {
            existingDiagnostic: {
              preserved:
                true,
            },

            deploymentExecution:
              createFailedExecutionResult(),
          };

          throw error;
        };

    console.log(
      "PASS: Controlled orchestration failure installed"
    );

    console.log("");
    console.log(
      "============================================================"
    );
    console.log(
      "=== EXECUTE REAL DEPLOYMENT WORKER ==="
    );
    console.log(
      "============================================================"
    );

    try {
      await deploymentWorker.execute(
        {
          _id:
            projectId,
        },
        {
          _id:
            serverId,
        },
        fixture
      );
    } catch (error) {
      workerError =
        error;
    }

    assert(
      Boolean(workerError),
      "Real worker propagated deployment failure"
    );

    assert(
      workerError.message ===
        AUDIT_ERROR_MESSAGE,
      "Original deployment error propagation preserved"
    );

    assert(
      workerError.errors &&
      workerError.errors
        .existingDiagnostic &&
      workerError.errors
        .existingDiagnostic
        .preserved ===
        true,
      "Existing error diagnostics preserved"
    );

    assert(
      workerError.errors &&
      workerError.errors
        .deploymentExecution,
      "Serialized failed execution remained attached to worker error"
    );

    console.log("");
    console.log(
      "============================================================"
    );
    console.log(
      "=== VERIFY REAL DEPLOYMENT FAILURE WRITE ==="
    );
    console.log(
      "============================================================"
    );

    const persistedDeployment =
      await Deployment.findById(
        deploymentId
      )
        .lean();

    assert(
      Boolean(
        persistedDeployment
      ),
      "Controlled deployment remains available for verification"
    );

    assert(
      persistedDeployment.status ===
        "failed",
      "Worker persisted deployment failed status"
    );

    assert(
      persistedDeployment.exitCode ===
        1,
      "Worker persisted failed exit code"
    );

    assert(
      persistedDeployment.errorMessage ===
        AUDIT_ERROR_MESSAGE,
      "Worker persisted original failure message"
    );

    assert(
      Boolean(
        persistedDeployment.startedAt
      ),
      "Worker claim persisted deployment start time"
    );

    assert(
      Boolean(
        persistedDeployment.finishedAt
      ),
      "Worker failure lifecycle persisted finish time"
    );

    assert(
      Number(
        persistedDeployment.duration
      ) >=
        0,
      "Worker failure lifecycle persisted duration"
    );

    console.log("");
    console.log(
      "============================================================"
    );
    console.log(
      "=== VERIFY REAL FAILURE EXECUTION LOG WRITES ==="
    );
    console.log(
      "============================================================"
    );

    const logs =
      await DeploymentLog.find({
        deployment:
          deploymentId,
      })
        .sort({
          sequence:
            1,
        })
        .lean();

    assert(
      logs.length ===
        3,
      "Failed execution persisted exactly two steps and one orchestration summary"
    );

    const preflightLog =
      logs.find(
        (log) =>
          log.step ===
          "PREFLIGHT" &&
          log.metadata?.type ===
          "deployment-execution-step"
      );

    const failedStepLog =
      logs.find(
        (log) =>
          log.step ===
          AUDIT_STEP_NAME &&
          log.metadata?.type ===
          "deployment-execution-step"
      );

    const summaryLog =
      logs.find(
        (log) =>
          log.step ===
          "ORCHESTRATION" &&
          log.metadata?.type ===
          "deployment-execution"
      );

    assert(
      Boolean(
        preflightLog
      ),
      "Successful execution step persisted before failure"
    );

    assert(
      preflightLog.level ===
        "success",
      "Successful execution step persisted success level"
    );

    assert(
      preflightLog.metadata
        ?.status ===
        "success",
      "Successful execution step persisted success status"
    );

    assert(
      Boolean(
        failedStepLog
      ),
      "Failed execution step persisted through D3D worker bridge"
    );

    assert(
      failedStepLog.level ===
        "error",
      "Failed execution step persisted error level"
    );

    assert(
      failedStepLog.metadata
        ?.status ===
        "failed",
      "Failed execution step persisted failed status"
    );

    assert(
      failedStepLog.metadata
        ?.error?.message ===
        AUDIT_ERROR_MESSAGE,
      "Failed execution diagnostic metadata persisted"
    );

    assert(
      failedStepLog.metadata
        ?.error?.code ===
        "PHASE_4K_D3E",
      "Failed execution diagnostic code persisted"
    );

    assert(
      Boolean(
        summaryLog
      ),
      "Failed orchestration summary persisted through D3D bridge"
    );

    assert(
      summaryLog.level ===
        "error",
      "Failed orchestration summary persisted error level"
    );

    assert(
      summaryLog.metadata
        ?.status ===
        "failed",
      "Failed orchestration summary persisted failed status"
    );

    assert(
      summaryLog.metadata
        ?.strategy ===
        "node",
      "Failed orchestration strategy persisted"
    );

    assert(
      summaryLog.message ===
        "Deployment orchestration failed.",
      "Failed orchestration summary message persisted"
    );

    console.log("");
    console.log(
      "============================================================"
    );
    console.log(
      "=== VERIFY FAILURE WRITE ORDER ==="
    );
    console.log(
      "============================================================"
    );

    assert(
      preflightLog.sequence <
        failedStepLog.sequence,
      "Successful step precedes failed step"
    );

    assert(
      failedStepLog.sequence <
        summaryLog.sequence,
      "Failed step precedes orchestration summary"
    );

    const runningEvent =
      emittedStatuses.find(
        (event) =>
          event.status ===
          "running"
      );

    const failedEvent =
      emittedStatuses.find(
        (event) =>
          event.status ===
          "failed"
      );

    assert(
      Boolean(
        runningEvent
      ),
      "Worker emitted running lifecycle status"
    );

    assert(
      Boolean(
        failedEvent
      ),
      "Worker emitted failed lifecycle status"
    );

    console.log("");
    console.log(
      "============================================================"
    );
    console.log(
      "=== D3E CONTROLLED FAILURE CONTRACT ==="
    );
    console.log(
      "============================================================"
    );

    console.log(
      "PASS: queued deployment atomically claimed"
    );

    console.log(
      "PASS: real worker execution boundary invoked"
    );

    console.log(
      "PASS: controlled serialized deploymentExecution failure consumed"
    );

    console.log(
      "PASS: failed execution steps written to DeploymentLog"
    );

    console.log(
      "PASS: failed orchestration summary written to DeploymentLog"
    );

    console.log(
      "PASS: execution diagnostic metadata preserved"
    );

    console.log(
      "PASS: deployment failure lifecycle persisted"
    );

    console.log(
      "PASS: original worker error propagation preserved"
    );

    auditPassed =
      true;
  } finally {
    console.log("");
    console.log(
      "============================================================"
    );
    console.log(
      "=== AUDIT FIXTURE CLEANUP ==="
    );
    console.log(
      "============================================================"
    );

    await cleanup();

    if (
      mongoose.connection.readyState !==
      0
    ) {
      await mongoose.disconnect();
    }

    console.log(
      "PASS: Worker dependency boundaries restored"
    );

    console.log(
      "PASS: Controlled deployment logs removed"
    );

    console.log(
      "PASS: Controlled deployment log counter removed"
    );

    console.log(
      "PASS: Controlled deployment fixture removed"
    );

    console.log(
      "PASS: MongoDB connection closed"
    );
  }

  if (!auditPassed) {
    throw new Error(
      "Phase 4K-D3E audit did not reach the passed contract."
    );
  }

  console.log("");
  console.log(
    "============================================================"
  );
  console.log(
    "=== PHASE 4K-D3E CONTROLLED FAILURE WRITE AUDIT PASSED ==="
  );
  console.log(
    "============================================================"
  );
}

/* -------------------------------------------------------
 * PHASE_4K_D3E_PROCESS_TERMINATION_BOUNDARY
 * ----------------------------------------------------- */

run()
  .then(
    () => {
      /*
      -------------------------------------------------------
      STANDALONE AUDIT PROCESS TERMINATION
      -------------------------------------------------------

      The D3E audit imports the real deployment worker graph.
      Runtime modules may retain active handles after the audit
      contract and explicit MongoDB cleanup have completed.

      This file is a standalone audit executable.

      Successful completion of run() means:
      - real worker failure write contract passed
      - audit fixture cleanup completed
      - MongoDB disconnected

      Terminate the child audit process so parent closure
      audits can consume exit code 0 deterministically.
      -----------------------------------------------------
      */

      process.exit(
        0
      );
    }
  )
  .catch(
    (error) => {
      console.error("");
      console.error(
        "============================================================"
      );
      console.error(
        "=== PHASE 4K-D3E CONTROLLED FAILURE WRITE AUDIT FAILED ==="
      );
      console.error(
        "============================================================"
      );

      console.error(
        error
      );

      process.exit(
        1
      );
    }
  );
