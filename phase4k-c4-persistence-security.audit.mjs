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

const forbiddenKeys =
  new Set([
    "server",
    "context",
    "deploymentcontext",
    "project",
    "password",
    "encryptedpassword",
    "encryptedpassphrase",
    "privatekey",
    "passphrase",
    "sshkey",
    "authtype",
    "token",
    "accesstoken",
    "refreshtoken",
    "authorization",
    "cookie",
    "secret",
    "clientsecret",
  ]);

const forbiddenValues = [
  "PHASE4KC4_PASSWORD",
  "PHASE4KC4_ENCRYPTED_PASSWORD",
  "PHASE4KC4_PRIVATE_KEY",
  "PHASE4KC4_PASSPHRASE",
  "PHASE4KC4_ACCESS_TOKEN",
  "PHASE4KC4_AUTHORIZATION",
  "PHASE4KC4_COOKIE",
  "PHASE4KC4_SECRET",
  "PHASE4KC4_SERVER",
  "PHASE4KC4_CONTEXT",
  "PHASE4KC4_PROJECT",
];

const assertAbsentDeep = (
  value,
  path = "root"
) => {
  if (
    value === null ||
    value === undefined
  ) {
    return;
  }

  if (
    Array.isArray(value)
  ) {
    value.forEach(
      (
        item,
        index
      ) => {
        assertAbsentDeep(
          item,
          `${path}[${index}]`
        );
      }
    );

    return;
  }

  if (
    typeof value !==
      "object"
  ) {
    return;
  }

  for (
    const [
      key,
      nestedValue,
    ] of Object.entries(
      value
    )
  ) {
    assert.equal(
      forbiddenKeys.has(
        String(key)
          .trim()
          .toLowerCase()
      ),
      false,
      `Forbidden persistence key "${key}" survived at ${path}.${key}`
    );

    assertAbsentDeep(
      nestedValue,
      `${path}.${key}`
    );
  }
};

const assertNoForbiddenValues = (
  value
) => {
  const serialized =
    JSON.stringify(
      value
    );

  for (
    const forbiddenValue of
    forbiddenValues
  ) {
    assert.equal(
      serialized.includes(
        forbiddenValue
      ),
      false,
      `Forbidden persistence value survived: ${forbiddenValue}`
    );
  }
};

/* -------------------------------------------------------
 * CREATE PERSISTENCE INSTANCE
 * ----------------------------------------------------- */

const persistence =
  new DeploymentExecutionPersistence();

/* -------------------------------------------------------
 * BASIC CONTRACT
 * ----------------------------------------------------- */

printSection(
  "PHASE 4K-C4 PERSISTENCE CONTRACT AUDIT"
);

assert.equal(
  typeof persistence.persist,
  "function"
);

pass(
  "Persistence exposes persist"
);

assert.equal(
  typeof persistence.createStepMetadata,
  "function"
);

pass(
  "Persistence exposes step metadata boundary"
);

assert.equal(
  typeof persistence.assertPersistenceContext,
  "function"
);

pass(
  "Persistence exposes context validation"
);

/* -------------------------------------------------------
 * CONTEXT VALIDATION
 * ----------------------------------------------------- */

printSection(
  "PERSISTENCE CONTEXT VALIDATION AUDIT"
);

assert.throws(
  () =>
    persistence.assertPersistenceContext({
      projectId:
        "project-test",

      serverId:
        "server-test",
    }),
  TypeError
);

pass(
  "Missing deployment ID rejected"
);

assert.throws(
  () =>
    persistence.assertPersistenceContext({
      deploymentId:
        "deployment-test",

      serverId:
        "server-test",
    }),
  TypeError
);

pass(
  "Missing project ID rejected"
);

assert.throws(
  () =>
    persistence.assertPersistenceContext({
      deploymentId:
        "deployment-test",

      projectId:
        "project-test",
    }),
  TypeError
);

pass(
  "Missing server ID rejected"
);

assert.doesNotThrow(
  () =>
    persistence.assertPersistenceContext({
      deploymentId:
        "deployment-test",

      projectId:
        "project-test",

      serverId:
        "server-test",
    })
);

pass(
  "Complete persistence context accepted"
);

/* -------------------------------------------------------
 * LEGITIMATE STEP METADATA
 * ----------------------------------------------------- */

printSection(
  "LEGITIMATE STEP METADATA AUDIT"
);

const legitimateStep = {
  name:
    "BUILD",

  status:
    "failed",

  startedAt:
    "2026-07-10T06:00:00.000Z",

  finishedAt:
    "2026-07-10T06:00:03.000Z",

  durationMs:
    3000,

  error: {
    name:
      "Error",

    message:
      "Build failed.",

    code:
      "DEPLOYMENT_BUILD_FAILED",

    statusCode:
      422,

    exitCode:
      23,

    timedOut:
      false,

    stdout:
      "safe stdout",

    stderr:
      "safe stderr",

    errors: {
      blockers: [
        "BUILD_FAILED",
      ],

      preflight: {
        ready:
          false,

        branch:
          "main",

        upstream:
          "origin/main",
      },
    },
  },
};

const legitimateMetadata =
  persistence.createStepMetadata(
    legitimateStep
  );

console.log(
  JSON.stringify(
    legitimateMetadata,
    null,
    2
  )
);

assert.equal(
  legitimateMetadata.type,
  "deployment-execution-step"
);

pass(
  "Step metadata type preserved"
);

assert.equal(
  legitimateMetadata.status,
  "failed"
);

pass(
  "Step status preserved"
);

assert.equal(
  legitimateMetadata.durationMs,
  3000
);

pass(
  "Step duration preserved"
);

assert.equal(
  legitimateMetadata.error.exitCode,
  23
);

pass(
  "Exit code preserved"
);

assert.equal(
  legitimateMetadata.error.timedOut,
  false
);

pass(
  "Timeout state preserved"
);

assert.equal(
  legitimateMetadata.error.stdout,
  "safe stdout"
);

pass(
  "stdout preserved"
);

assert.equal(
  legitimateMetadata.error.stderr,
  "safe stderr"
);

pass(
  "stderr preserved"
);

assert.deepEqual(
  legitimateMetadata.error.errors.blockers,
  [
    "BUILD_FAILED",
  ]
);

pass(
  "Blockers preserved"
);

assert.equal(
  legitimateMetadata.error.errors.preflight.branch,
  "main"
);

pass(
  "Preflight diagnostics preserved"
);

/* -------------------------------------------------------
 * RESULT OBJECT GRAPH ATTACK
 * ----------------------------------------------------- */

printSection(
  "RESULT OBJECT GRAPH ATTACK AUDIT"
);

const maliciousResultStep = {
  name:
    "STRATEGY_RESOLUTION",

  status:
    "success",

  startedAt:
    "2026-07-10T06:00:00.000Z",

  finishedAt:
    "2026-07-10T06:00:01.000Z",

  durationMs:
    1000,

  result: {
    strategy:
      "node",

    projectPath:
      "/var/www/project",

    server: {
      marker:
        "PHASE4KC4_SERVER",

      encryptedPassword:
        "PHASE4KC4_ENCRYPTED_PASSWORD",
    },

    context: {
      marker:
        "PHASE4KC4_CONTEXT",

      privateKey:
        "PHASE4KC4_PRIVATE_KEY",
    },

    project: {
      marker:
        "PHASE4KC4_PROJECT",

      password:
        "PHASE4KC4_PASSWORD",
    },

    nested: {
      deeper: {
        passphrase:
          "PHASE4KC4_PASSPHRASE",

        accessToken:
          "PHASE4KC4_ACCESS_TOKEN",

        authorization:
          "PHASE4KC4_AUTHORIZATION",

        cookie:
          "PHASE4KC4_COOKIE",

        secret:
          "PHASE4KC4_SECRET",
      },
    },
  },
};

const maliciousResultMetadata =
  persistence.createStepMetadata(
    maliciousResultStep
  );

console.log(
  JSON.stringify(
    maliciousResultMetadata,
    null,
    2
  )
);

assert.equal(
  maliciousResultMetadata.result.strategy,
  "node"
);

pass(
  "Safe strategy result preserved"
);

assert.equal(
  maliciousResultMetadata.result.projectPath,
  "/var/www/project"
);

pass(
  "Safe project path preserved"
);

assertAbsentDeep(
  maliciousResultMetadata
);

pass(
  "Sensitive result keys rejected before persistence"
);

assertNoForbiddenValues(
  maliciousResultMetadata
);

pass(
  "Sensitive result values rejected before persistence"
);

/* -------------------------------------------------------
 * ERROR OBJECT GRAPH ATTACK
 * ----------------------------------------------------- */

printSection(
  "ERROR OBJECT GRAPH ATTACK AUDIT"
);

const maliciousErrorStep = {
  name:
    "BUILD",

  status:
    "failed",

  startedAt:
    "2026-07-10T06:00:00.000Z",

  finishedAt:
    "2026-07-10T06:00:02.000Z",

  durationMs:
    2000,

  error: {
    name:
      "Error",

    message:
      "Controlled build failure.",

    statusCode:
      422,

    exitCode:
      71,

    timedOut:
      false,

    stdout:
      "safe stdout",

    stderr:
      "safe stderr",

    errors: {
      blockers: [
        "BUILD_FAILED",
      ],

      preflight: {
        ready:
          false,

        branch:
          "main",

        server: {
          encryptedPassword:
            "PHASE4KC4_ENCRYPTED_PASSWORD",
        },

        context: {
          privateKey:
            "PHASE4KC4_PRIVATE_KEY",
        },

        project: {
          password:
            "PHASE4KC4_PASSWORD",
        },

        nested: {
          deeper: {
            passphrase:
              "PHASE4KC4_PASSPHRASE",

            accessToken:
              "PHASE4KC4_ACCESS_TOKEN",

            authorization:
              "PHASE4KC4_AUTHORIZATION",
          },
        },
      },

      randomFutureObject: {
        cookie:
          "PHASE4KC4_COOKIE",

        secret:
          "PHASE4KC4_SECRET",
      },
    },
  },
};

const maliciousErrorMetadata =
  persistence.createStepMetadata(
    maliciousErrorStep
  );

console.log(
  JSON.stringify(
    maliciousErrorMetadata,
    null,
    2
  )
);

assert.equal(
  maliciousErrorMetadata.error.exitCode,
  71
);

pass(
  "Safe error exit code preserved"
);

assert.equal(
  maliciousErrorMetadata.error.stderr,
  "safe stderr"
);

pass(
  "Safe error stderr preserved"
);

assert.deepEqual(
  maliciousErrorMetadata.error.errors.blockers,
  [
    "BUILD_FAILED",
  ]
);

pass(
  "Safe error blockers preserved"
);

assertAbsentDeep(
  maliciousErrorMetadata
);

pass(
  "Sensitive error keys rejected before persistence"
);

assertNoForbiddenValues(
  maliciousErrorMetadata
);

pass(
  "Sensitive error values rejected before persistence"
);

/* -------------------------------------------------------
 * ARRAY OBJECT GRAPH ATTACK
 * ----------------------------------------------------- */

printSection(
  "PERSISTENCE ARRAY ATTACK AUDIT"
);

const maliciousArrayStep = {
  name:
    "PREFLIGHT",

  status:
    "failed",

  result: {
    blockers: [
      "SAFE_BLOCKER",

      {
        server: {
          encryptedPassword:
            "PHASE4KC4_ENCRYPTED_PASSWORD",
        },
      },

      {
        nested: {
          privateKey:
            "PHASE4KC4_PRIVATE_KEY",
        },
      },
    ],
  },
};

const maliciousArrayMetadata =
  persistence.createStepMetadata(
    maliciousArrayStep
  );

console.log(
  JSON.stringify(
    maliciousArrayMetadata,
    null,
    2
  )
);

assertAbsentDeep(
  maliciousArrayMetadata
);

pass(
  "Sensitive keys inside persistence arrays rejected"
);

assertNoForbiddenValues(
  maliciousArrayMetadata
);

pass(
  "Sensitive values inside persistence arrays rejected"
);

/* -------------------------------------------------------
 * FINAL RESULT
 * ----------------------------------------------------- */

printSection(
  "PHASE 4K-C4 PERSISTENCE SECURITY AUDIT PASSED"
);

console.log(
  "PHASE 4K-C4 PERSISTENCE SECURITY BOUNDARY PASSED"
);
