import assert
  from "node:assert/strict";

import {
  DeploymentExecutionPersistence,
} from "./integrations/deployment/orchestration/deployment-execution.persistence.js";

/* -------------------------------------------------------
 * AUDIT HELPERS
 * ----------------------------------------------------- */

const printSection = (
  title
) => {
  console.log("");
  console.log(
    "============================================================"
  );
  console.log(
    `=== ${title} ===`
  );
  console.log(
    "============================================================"
  );
};

const pass = (
  message
) => {
  console.log(
    `PASS: ${message}`
  );
};

const createHarness = () => {
  const writes = [];

  const persistence =
    new DeploymentExecutionPersistence();

  persistence.persistExecutionSummary =
    async ({
      deploymentId,
      projectId,
      serverId,
      executionResult,
    }) => {
      writes.push({
        deploymentId,
        projectId,
        serverId,

        step:
          "ORCHESTRATION",

        status:
          executionResult.status,

        level:
          persistence.resolveExecutionLevel(
            executionResult.status
          ),
      });
    };

  persistence.persistExecutionStep =
    async ({
      deploymentId,
      projectId,
      serverId,
      step,
    }) => {
      writes.push({
        deploymentId,
        projectId,
        serverId,

        step:
          String(
            step.name ??
            "UNKNOWN"
          )
            .trim()
            .toUpperCase(),

        status:
          step.status,

        level:
          persistence.resolveStepLevel(
            step.status
          ),
      });
    };

  return {
    persistence,
    writes,
  };
};

/* -------------------------------------------------------
 * SUCCESS ORDERING
 * ----------------------------------------------------- */

printSection(
  "PHASE 4K-C6 SUCCESS ORDERING AUDIT"
);

const successHarness =
  createHarness();

const successResult = {
  status:
    "success",

  strategy:
    "node",

  startedAt:
    "2026-07-10T07:00:00.000Z",

  finishedAt:
    "2026-07-10T07:00:10.000Z",

  durationMs:
    10000,

  steps: [
    {
      name:
        "PREFLIGHT",

      status:
        "success",
    },

    {
      name:
        "SOURCE_UPDATE",

      status:
        "success",
    },

    {
      name:
        "STRATEGY_RESOLUTION",

      status:
        "success",
    },

    {
      name:
        "DEPENDENCIES",

      status:
        "success",
    },

    {
      name:
        "BUILD",

      status:
        "success",
    },
  ],
};

await successHarness.persistence.persist({
  deploymentId:
    "deployment-phase4k-c6-success",

  projectId:
    "project-phase4k-c6-success",

  serverId:
    "server-phase4k-c6-success",

  execution: {
    result() {
      return successResult;
    },
  },
});

console.log(
  JSON.stringify(
    successHarness.writes,
    null,
    2
  )
);

assert.deepEqual(
  successHarness.writes.map(
    (write) =>
      write.step
  ),
  [
    "PREFLIGHT",
    "SOURCE_UPDATE",
    "STRATEGY_RESOLUTION",
    "DEPENDENCIES",
    "BUILD",
    "ORCHESTRATION",
  ]
);

pass(
  "Success execution persists steps before final summary"
);

assert.equal(
  successHarness.writes[
    successHarness.writes.length - 1
  ].step,
  "ORCHESTRATION"
);

pass(
  "Success orchestration summary is final record"
);

assert.equal(
  successHarness.writes[
    successHarness.writes.length - 1
  ].status,
  "success"
);

pass(
  "Success final summary records successful execution"
);

assert.equal(
  successHarness.writes[
    successHarness.writes.length - 1
  ].level,
  "success"
);

pass(
  "Success final summary uses success level"
);

/* -------------------------------------------------------
 * FAILURE ORDERING
 * ----------------------------------------------------- */

printSection(
  "PHASE 4K-C6 FAILURE ORDERING AUDIT"
);

const failureHarness =
  createHarness();

const failureResult = {
  status:
    "failed",

  strategy:
    "python",

  startedAt:
    "2026-07-10T07:10:00.000Z",

  finishedAt:
    "2026-07-10T07:10:07.000Z",

  durationMs:
    7000,

  steps: [
    {
      name:
        "PREFLIGHT",

      status:
        "success",
    },

    {
      name:
        "SOURCE_UPDATE",

      status:
        "success",
    },

    {
      name:
        "STRATEGY_RESOLUTION",

      status:
        "success",
    },

    {
      name:
        "DEPENDENCIES",

      status:
        "failed",
    },
  ],
};

await failureHarness.persistence.persist({
  deploymentId:
    "deployment-phase4k-c6-failure",

  projectId:
    "project-phase4k-c6-failure",

  serverId:
    "server-phase4k-c6-failure",

  execution: {
    result() {
      return failureResult;
    },
  },
});

console.log(
  JSON.stringify(
    failureHarness.writes,
    null,
    2
  )
);

assert.deepEqual(
  failureHarness.writes.map(
    (write) =>
      write.step
  ),
  [
    "PREFLIGHT",
    "SOURCE_UPDATE",
    "STRATEGY_RESOLUTION",
    "DEPENDENCIES",
    "ORCHESTRATION",
  ]
);

pass(
  "Failed execution persists completed steps before final summary"
);

assert.equal(
  failureHarness.writes[3].step,
  "DEPENDENCIES"
);

assert.equal(
  failureHarness.writes[3].status,
  "failed"
);

assert.equal(
  failureHarness.writes[3].level,
  "error"
);

pass(
  "Failed deployment step precedes final summary"
);

assert.equal(
  failureHarness.writes[4].step,
  "ORCHESTRATION"
);

assert.equal(
  failureHarness.writes[4].status,
  "failed"
);

assert.equal(
  failureHarness.writes[4].level,
  "error"
);

pass(
  "Failed orchestration summary is final error record"
);

/* -------------------------------------------------------
 * EMPTY EXECUTION ORDERING
 * ----------------------------------------------------- */

printSection(
  "PHASE 4K-C6 EMPTY EXECUTION ORDERING AUDIT"
);

const emptyHarness =
  createHarness();

await emptyHarness.persistence.persist({
  deploymentId:
    "deployment-phase4k-c6-empty",

  projectId:
    "project-phase4k-c6-empty",

  serverId:
    "server-phase4k-c6-empty",

  execution: {
    result() {
      return {
        status:
          "success",

        strategy:
          null,

        startedAt:
          "2026-07-10T07:20:00.000Z",

        finishedAt:
          "2026-07-10T07:20:00.000Z",

        durationMs:
          0,

        steps:
          [],
      };
    },
  },
});

assert.equal(
  emptyHarness.writes.length,
  1
);

pass(
  "Empty execution persists one summary"
);

assert.equal(
  emptyHarness.writes[0].step,
  "ORCHESTRATION"
);

pass(
  "Empty execution summary remains valid final record"
);

/* -------------------------------------------------------
 * RELATIONSHIP ORDERING CONTRACT
 * ----------------------------------------------------- */

printSection(
  "PHASE 4K-C6 RELATIONSHIP CONTRACT AUDIT"
);

for (
  const write of
  successHarness.writes
) {
  assert.equal(
    write.deploymentId,
    "deployment-phase4k-c6-success"
  );

  assert.equal(
    write.projectId,
    "project-phase4k-c6-success"
  );

  assert.equal(
    write.serverId,
    "server-phase4k-c6-success"
  );
}

pass(
  "Ordered success writes preserve deployment relationships"
);

for (
  const write of
  failureHarness.writes
) {
  assert.equal(
    write.deploymentId,
    "deployment-phase4k-c6-failure"
  );

  assert.equal(
    write.projectId,
    "project-phase4k-c6-failure"
  );

  assert.equal(
    write.serverId,
    "server-phase4k-c6-failure"
  );
}

pass(
  "Ordered failure writes preserve deployment relationships"
);

/* -------------------------------------------------------
 * FINAL RESULT
 * ----------------------------------------------------- */

printSection(
  "PHASE 4K-C6 FINAL SUMMARY ORDERING AUDIT PASSED"
);

console.log(
  "PHASE 4K-C6 FINAL SUMMARY ORDERING CONTRACT PASSED"
);
