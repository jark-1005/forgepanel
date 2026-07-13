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

const createPersistenceHarness = () => {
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
        type:
          "summary",

        deploymentId,
        projectId,
        serverId,

        level:
          persistence.resolveExecutionLevel(
            executionResult.status
          ),

        step:
          "ORCHESTRATION",

        message:
          persistence.resolveExecutionMessage(
            executionResult.status
          ),

        metadata: {
          type:
            "deployment-execution",

          status:
            executionResult.status,

          strategy:
            executionResult.strategy,

          startedAt:
            executionResult.startedAt,

          finishedAt:
            executionResult.finishedAt,

          durationMs:
            executionResult.durationMs,
        },
      });

      return writes[
        writes.length - 1
      ];
    };

  persistence.persistExecutionStep =
    async ({
      deploymentId,
      projectId,
      serverId,
      step,
    }) => {
      const write = {
        type:
          "step",

        deploymentId,
        projectId,
        serverId,

        level:
          persistence.resolveStepLevel(
            step.status
          ),

        step:
          String(
            step.name ??
            "UNKNOWN"
          )
            .trim()
            .toUpperCase(),

        message:
          persistence.resolveStepMessage(
            step
          ),

        metadata:
          persistence.createStepMetadata(
            step
          ),
      };

      writes.push(
        write
      );

      return write;
    };

  return {
    persistence,
    writes,
  };
};

/* -------------------------------------------------------
 * SUCCESS EXECUTION
 * ----------------------------------------------------- */

printSection(
  "PHASE 4K-C5 SUCCESS WRITE CONTRACT AUDIT"
);

const successHarness =
  createPersistenceHarness();

const successExecutionResult = {
  projectId:
    "project-phase4k-c5-success",

  serverId:
    "server-phase4k-c5-success",

  status:
    "success",

  strategy:
    "node",

  startedAt:
    "2026-07-10T06:00:00.000Z",

  finishedAt:
    "2026-07-10T06:00:10.000Z",

  durationMs:
    10000,

  steps: [
    {
      name:
        "PREFLIGHT",

      status:
        "success",

      startedAt:
        "2026-07-10T06:00:00.000Z",

      finishedAt:
        "2026-07-10T06:00:01.000Z",

      durationMs:
        1000,

      result: {
        ready:
          true,

        branch:
          "main",

        upstream:
          "origin/main",

        blockers:
          [],
      },
    },

    {
      name:
        "SOURCE_UPDATE",

      status:
        "success",

      startedAt:
        "2026-07-10T06:00:01.000Z",

      finishedAt:
        "2026-07-10T06:00:03.000Z",

      durationMs:
        2000,

      result: {
        updated:
          true,

        currentCommit:
          "commit-after",
      },
    },

    {
      name:
        "STRATEGY_RESOLUTION",

      status:
        "success",

      startedAt:
        "2026-07-10T06:00:03.000Z",

      finishedAt:
        "2026-07-10T06:00:04.000Z",

      durationMs:
        1000,

      result: {
        strategy:
          "node",

        projectPath:
          "/var/www/project",
      },
    },

    {
      name:
        "DEPENDENCIES",

      status:
        "success",

      startedAt:
        "2026-07-10T06:00:04.000Z",

      finishedAt:
        "2026-07-10T06:00:08.000Z",

      durationMs:
        4000,

      result: {
        installed:
          true,
      },
    },

    {
      name:
        "BUILD",

      status:
        "success",

      startedAt:
        "2026-07-10T06:00:08.000Z",

      finishedAt:
        "2026-07-10T06:00:10.000Z",

      durationMs:
        2000,

      result: {
        built:
          true,
      },
    },
  ],
};

const successExecution = {
  result() {
    return successExecutionResult;
  },
};

const successPersistResult =
  await successHarness.persistence.persist({
    deploymentId:
      "deployment-phase4k-c5-success",

    projectId:
      "project-phase4k-c5-success",

    serverId:
      "server-phase4k-c5-success",

    execution:
      successExecution,
  });

console.log(
  JSON.stringify(
    successHarness.writes,
    null,
    2
  )
);

assert.equal(
  successPersistResult,
  successExecutionResult
);

pass(
  "Persistence returns original execution result"
);

assert.equal(
  successHarness.writes.length,
  6
);

pass(
  "Success execution creates one summary and five step writes"
);

assert.deepEqual(
  successHarness.writes.map(
    (write) =>
      write.step
  ),
  [
    "ORCHESTRATION",
    "PREFLIGHT",
    "SOURCE_UPDATE",
    "STRATEGY_RESOLUTION",
    "DEPENDENCIES",
    "BUILD",
  ]
);

pass(
  "Success writes preserve deployment execution order"
);

assert.deepEqual(
  successHarness.writes.map(
    (write) =>
      write.level
  ),
  [
    "success",
    "success",
    "success",
    "success",
    "success",
    "success",
  ]
);

pass(
  "Success writes use success log level"
);

for (
  const write of
  successHarness.writes
) {
  assert.equal(
    write.deploymentId,
    "deployment-phase4k-c5-success"
  );

  assert.equal(
    write.projectId,
    "project-phase4k-c5-success"
  );

  assert.equal(
    write.serverId,
    "server-phase4k-c5-success"
  );
}

pass(
  "Success writes preserve deployment relationships"
);

assert.equal(
  successHarness.writes[0]
    .metadata.strategy,
  "node"
);

pass(
  "Execution summary preserves strategy"
);

assert.equal(
  successHarness.writes[1]
    .metadata.result.ready,
  true
);

pass(
  "Preflight write preserves safe result"
);

assert.equal(
  successHarness.writes[3]
    .metadata.result.strategy,
  "node"
);

pass(
  "Strategy write preserves projected strategy"
);

assert.equal(
  successHarness.writes[5]
    .metadata.result.built,
  true
);

pass(
  "Build write preserves build result"
);

/* -------------------------------------------------------
 * FAILED EXECUTION
 * ----------------------------------------------------- */

printSection(
  "PHASE 4K-C5 FAILURE WRITE CONTRACT AUDIT"
);

const failureHarness =
  createPersistenceHarness();

const failureExecutionResult = {
  projectId:
    "project-phase4k-c5-failure",

  serverId:
    "server-phase4k-c5-failure",

  status:
    "failed",

  strategy:
    "python",

  startedAt:
    "2026-07-10T06:10:00.000Z",

  finishedAt:
    "2026-07-10T06:10:07.000Z",

  durationMs:
    7000,

  steps: [
    {
      name:
        "PREFLIGHT",

      status:
        "success",

      startedAt:
        "2026-07-10T06:10:00.000Z",

      finishedAt:
        "2026-07-10T06:10:01.000Z",

      durationMs:
        1000,

      result: {
        ready:
          true,

        blockers:
          [],
      },
    },

    {
      name:
        "SOURCE_UPDATE",

      status:
        "success",

      startedAt:
        "2026-07-10T06:10:01.000Z",

      finishedAt:
        "2026-07-10T06:10:02.000Z",

      durationMs:
        1000,

      result: {
        updated:
          true,
      },
    },

    {
      name:
        "STRATEGY_RESOLUTION",

      status:
        "success",

      startedAt:
        "2026-07-10T06:10:02.000Z",

      finishedAt:
        "2026-07-10T06:10:03.000Z",

      durationMs:
        1000,

      result: {
        strategy:
          "python",

        projectPath:
          "/var/www/python-project",
      },
    },

    {
      name:
        "DEPENDENCIES",

      status:
        "failed",

      startedAt:
        "2026-07-10T06:10:03.000Z",

      finishedAt:
        "2026-07-10T06:10:07.000Z",

      durationMs:
        4000,

      error: {
        name:
          "Error",

        message:
          "Dependency installation failed.",

        code:
          "DEPLOYMENT_DEPENDENCIES_FAILED",

        statusCode:
          422,

        exitCode:
          17,

        timedOut:
          false,

        stdout:
          "safe dependency stdout",

        stderr:
          "safe dependency stderr",

        errors: {
          blockers: [
            "DEPENDENCY_INSTALL_FAILED",
          ],
        },
      },
    },
  ],
};

const failureExecution = {
  result() {
    return failureExecutionResult;
  },
};

const failurePersistResult =
  await failureHarness.persistence.persist({
    deploymentId:
      "deployment-phase4k-c5-failure",

    projectId:
      "project-phase4k-c5-failure",

    serverId:
      "server-phase4k-c5-failure",

    execution:
      failureExecution,
  });

console.log(
  JSON.stringify(
    failureHarness.writes,
    null,
    2
  )
);

assert.equal(
  failurePersistResult,
  failureExecutionResult
);

pass(
  "Failed persistence returns original execution result"
);

assert.equal(
  failureHarness.writes.length,
  5
);

pass(
  "Failed execution creates one summary and four completed step writes"
);

assert.deepEqual(
  failureHarness.writes.map(
    (write) =>
      write.step
  ),
  [
    "ORCHESTRATION",
    "PREFLIGHT",
    "SOURCE_UPDATE",
    "STRATEGY_RESOLUTION",
    "DEPENDENCIES",
  ]
);

pass(
  "Failed writes preserve completed execution order"
);

assert.equal(
  failureHarness.writes[0].level,
  "error"
);

pass(
  "Failed execution summary uses error level"
);

assert.equal(
  failureHarness.writes[4].level,
  "error"
);

pass(
  "Failed deployment step uses error level"
);

assert.equal(
  failureHarness.writes[4]
    .metadata.error.exitCode,
  17
);

pass(
  "Failed step preserves exit code"
);

assert.equal(
  failureHarness.writes[4]
    .metadata.error.timedOut,
  false
);

pass(
  "Failed step preserves timeout state"
);

assert.equal(
  failureHarness.writes[4]
    .metadata.error.stdout,
  "safe dependency stdout"
);

pass(
  "Failed step preserves stdout"
);

assert.equal(
  failureHarness.writes[4]
    .metadata.error.stderr,
  "safe dependency stderr"
);

pass(
  "Failed step preserves stderr"
);

assert.deepEqual(
  failureHarness.writes[4]
    .metadata.error.errors.blockers,
  [
    "DEPENDENCY_INSTALL_FAILED",
  ]
);

pass(
  "Failed step preserves blockers"
);

for (
  const write of
  failureHarness.writes
) {
  assert.equal(
    write.deploymentId,
    "deployment-phase4k-c5-failure"
  );

  assert.equal(
    write.projectId,
    "project-phase4k-c5-failure"
  );

  assert.equal(
    write.serverId,
    "server-phase4k-c5-failure"
  );
}

pass(
  "Failure writes preserve deployment relationships"
);

/* -------------------------------------------------------
 * EMPTY STEP EXECUTION
 * ----------------------------------------------------- */

printSection(
  "PHASE 4K-C5 EMPTY STEP CONTRACT AUDIT"
);

const emptyHarness =
  createPersistenceHarness();

const emptyExecutionResult = {
  projectId:
    "project-phase4k-c5-empty",

  serverId:
    "server-phase4k-c5-empty",

  status:
    "success",

  strategy:
    null,

  startedAt:
    "2026-07-10T06:20:00.000Z",

  finishedAt:
    "2026-07-10T06:20:00.000Z",

  durationMs:
    0,

  steps:
    [],
};

await emptyHarness.persistence.persist({
  deploymentId:
    "deployment-phase4k-c5-empty",

  projectId:
    "project-phase4k-c5-empty",

  serverId:
    "server-phase4k-c5-empty",

  execution: {
    result() {
      return emptyExecutionResult;
    },
  },
});

assert.equal(
  emptyHarness.writes.length,
  1
);

pass(
  "Empty execution creates summary write only"
);

assert.equal(
  emptyHarness.writes[0].step,
  "ORCHESTRATION"
);

pass(
  "Empty execution summary uses orchestration step"
);

/* -------------------------------------------------------
 * FINAL RESULT
 * ----------------------------------------------------- */

printSection(
  "PHASE 4K-C5 PERSISTENCE WRITE CONTRACT AUDIT PASSED"
);

console.log(
  "PHASE 4K-C5 PERSISTENCE WRITE CONTRACT PASSED"
);
