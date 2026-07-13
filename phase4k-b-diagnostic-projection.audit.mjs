import assert
  from "node:assert/strict";

import {
  DEPLOYMENT_ERROR_DIAGNOSTIC_FIELDS,
  isPlainObject,
  cloneDiagnosticValue,
  projectDeploymentErrorDiagnostics,
} from "./integrations/deployment/orchestration/deployment-error-diagnostics.js";

import {
  DeploymentStepRunner,
} from "./integrations/deployment/orchestration/deployment-step-runner.js";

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

const assertAbsentDeep = (
  value,
  forbiddenKeys,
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
          forbiddenKeys,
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
        key.toLowerCase()
      ),
      false,
      `Forbidden diagnostic key "${key}" survived at ${path}.${key}`
    );

    assertAbsentDeep(
      nestedValue,
      forbiddenKeys,
      `${path}.${key}`
    );
  }
};

const assertDoesNotContainValue =
  (
    value,
    forbiddenValues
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
        `Forbidden diagnostic value survived: ${forbiddenValue}`
      );
    }
  };

/* -------------------------------------------------------
 * FORBIDDEN DIAGNOSTIC MATERIAL
 * ----------------------------------------------------- */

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

const forbiddenValues =
  [
    "PHASE4K_SECRET_PASSWORD",
    "PHASE4K_ENCRYPTED_PASSWORD",
    "PHASE4K_PRIVATE_KEY",
    "PHASE4K_PASSPHRASE",
    "PHASE4K_ACCESS_TOKEN",
    "PHASE4K_AUTHORIZATION",
    "PHASE4K_COOKIE",
    "PHASE4K_CLIENT_SECRET",
    "PHASE4K_SERVER_OBJECT",
    "PHASE4K_CONTEXT_OBJECT",
    "PHASE4K_PROJECT_OBJECT",
  ];

/* -------------------------------------------------------
 * EXPORT CONTRACT
 * ----------------------------------------------------- */

printSection(
  "PHASE 4K-B EXPORT CONTRACT AUDIT"
);

assert.equal(
  Array.isArray(
    DEPLOYMENT_ERROR_DIAGNOSTIC_FIELDS
  ),
  true
);

pass(
  "Diagnostic field allowlist is exported"
);

assert.equal(
  typeof isPlainObject,
  "function"
);

pass(
  "Plain object validator is exported"
);

assert.equal(
  typeof cloneDiagnosticValue,
  "function"
);

pass(
  "Diagnostic clone function is exported"
);

assert.equal(
  typeof projectDeploymentErrorDiagnostics,
  "function"
);

pass(
  "Diagnostic projector is exported"
);

/* -------------------------------------------------------
 * PLAIN OBJECT CONTRACT
 * ----------------------------------------------------- */

printSection(
  "PLAIN OBJECT CONTRACT AUDIT"
);

assert.equal(
  isPlainObject({}),
  true
);

pass(
  "Plain object accepted"
);

assert.equal(
  isPlainObject(
    Object.create(null)
  ),
  true
);

pass(
  "Null-prototype object accepted"
);

assert.equal(
  isPlainObject([]),
  false
);

pass(
  "Array rejected as plain object"
);

assert.equal(
  isPlainObject(
    new Date()
  ),
  false
);

pass(
  "Date instance rejected as plain object"
);

class DangerousDiagnosticObject {
  constructor() {
    this.privateKey =
      "PHASE4K_PRIVATE_KEY";
  }
}

assert.equal(
  isPlainObject(
    new DangerousDiagnosticObject()
  ),
  false
);

pass(
  "Class instance rejected as plain object"
);

/* -------------------------------------------------------
 * LEGITIMATE DIAGNOSTIC PRESERVATION
 * ----------------------------------------------------- */

printSection(
  "LEGITIMATE DIAGNOSTIC PRESERVATION AUDIT"
);

const legitimateError =
  new Error(
    "Controlled deployment failure."
  );

legitimateError.code =
  "DEPLOYMENT_BUILD_FAILED";

legitimateError.statusCode =
  422;

legitimateError.exitCode =
  23;

legitimateError.timedOut =
  false;

legitimateError.stdout =
  "controlled stdout";

legitimateError.stderr =
  "controlled stderr";

legitimateError.errors = {
  blockers: [
    "WORKING_TREE_DIRTY",
  ],

  preflight: {
    ready:
      false,

    branch:
      "main",

    upstream:
      "origin/main",

    localCommit:
      "commit-before",

    remoteCommit:
      "commit-after",

    ahead:
      0,

    behind:
      1,

    workingTree: {
      clean:
        false,

      modified:
        1,

      untracked:
        0,
    },
  },

  expectedRemoteCommit:
    "commit-after",

  currentCommit:
    "commit-before",

  remoteCommit:
    "commit-after",

  tracking: {
    ahead:
      0,

    behind:
      1,
  },

  workingTree: {
    clean:
      false,

    modified:
      1,

    untracked:
      0,
  },

  strategy:
    "node",

  strategies: [
    "node",
    "python",
  ],
};

const legitimateDiagnostics =
  projectDeploymentErrorDiagnostics(
    legitimateError
  );

console.log(
  JSON.stringify(
    legitimateDiagnostics,
    null,
    2
  )
);

assert.equal(
  legitimateDiagnostics.code,
  "DEPLOYMENT_BUILD_FAILED"
);

pass(
  "Error code preserved"
);

assert.equal(
  legitimateDiagnostics.statusCode,
  422
);

pass(
  "Status code preserved"
);

assert.equal(
  legitimateDiagnostics.exitCode,
  23
);

pass(
  "Exit code preserved"
);

assert.equal(
  legitimateDiagnostics.timedOut,
  false
);

pass(
  "Timeout state preserved"
);

assert.equal(
  legitimateDiagnostics.stdout,
  "controlled stdout"
);

pass(
  "stdout preserved"
);

assert.equal(
  legitimateDiagnostics.stderr,
  "controlled stderr"
);

pass(
  "stderr preserved"
);

assert.deepEqual(
  legitimateDiagnostics.blockers,
  [
    "WORKING_TREE_DIRTY",
  ]
);

pass(
  "Deployment blockers preserved"
);

assert.equal(
  legitimateDiagnostics.preflight.ready,
  false
);

pass(
  "Preflight ready state preserved"
);

assert.equal(
  legitimateDiagnostics.preflight.branch,
  "main"
);

pass(
  "Preflight branch preserved"
);

assert.equal(
  legitimateDiagnostics.preflight
    .workingTree.clean,
  false
);

pass(
  "Preflight working tree diagnostics preserved"
);

assert.equal(
  legitimateDiagnostics
    .expectedRemoteCommit,
  "commit-after"
);

pass(
  "Expected remote commit preserved"
);

assert.equal(
  legitimateDiagnostics.currentCommit,
  "commit-before"
);

pass(
  "Current commit preserved"
);

assert.equal(
  legitimateDiagnostics.remoteCommit,
  "commit-after"
);

pass(
  "Remote commit preserved"
);

assert.equal(
  legitimateDiagnostics.tracking.behind,
  1
);

pass(
  "Tracking diagnostics preserved"
);

assert.equal(
  legitimateDiagnostics.workingTree.modified,
  1
);

pass(
  "Working tree diagnostics preserved"
);

assert.equal(
  legitimateDiagnostics.strategy,
  "node"
);

pass(
  "Strategy diagnostic preserved"
);

assert.deepEqual(
  legitimateDiagnostics.strategies,
  [
    "node",
    "python",
  ]
);

pass(
  "Strategy ambiguity diagnostics preserved"
);

/* -------------------------------------------------------
 * TOP-LEVEL OBJECT GRAPH ATTACK
 * ----------------------------------------------------- */

printSection(
  "TOP-LEVEL OBJECT GRAPH ATTACK AUDIT"
);

const topLevelAttackError =
  new Error(
    "Top-level diagnostic attack."
  );

topLevelAttackError.errors = {
  exitCode:
    41,

  stderr:
    "safe build failure",

  server: {
    marker:
      "PHASE4K_SERVER_OBJECT",

    encryptedPassword:
      "PHASE4K_ENCRYPTED_PASSWORD",
  },

  context: {
    marker:
      "PHASE4K_CONTEXT_OBJECT",
  },

  deploymentContext: {
    privateKey:
      "PHASE4K_PRIVATE_KEY",
  },

  project: {
    marker:
      "PHASE4K_PROJECT_OBJECT",
  },

  password:
    "PHASE4K_SECRET_PASSWORD",

  encryptedPassword:
    "PHASE4K_ENCRYPTED_PASSWORD",

  encryptedPassphrase:
    "PHASE4K_PASSPHRASE",

  privateKey:
    "PHASE4K_PRIVATE_KEY",

  passphrase:
    "PHASE4K_PASSPHRASE",

  accessToken:
    "PHASE4K_ACCESS_TOKEN",

  authorization:
    "PHASE4K_AUTHORIZATION",

  cookie:
    "PHASE4K_COOKIE",

  clientSecret:
    "PHASE4K_CLIENT_SECRET",

  randomFutureObject: {
    password:
      "PHASE4K_SECRET_PASSWORD",
  },
};

const topLevelDiagnostics =
  projectDeploymentErrorDiagnostics(
    topLevelAttackError
  );

console.log(
  JSON.stringify(
    topLevelDiagnostics,
    null,
    2
  )
);

assert.equal(
  topLevelDiagnostics.exitCode,
  41
);

pass(
  "Safe top-level exitCode preserved"
);

assert.equal(
  topLevelDiagnostics.stderr,
  "safe build failure"
);

pass(
  "Safe top-level stderr preserved"
);

assertAbsentDeep(
  topLevelDiagnostics,
  forbiddenKeys
);

pass(
  "Top-level object graph attack keys rejected"
);

assertDoesNotContainValue(
  topLevelDiagnostics,
  forbiddenValues
);

pass(
  "Top-level object graph attack values rejected"
);

/* -------------------------------------------------------
 * NESTED PREFLIGHT ATTACK
 * ----------------------------------------------------- */

printSection(
  "NESTED PREFLIGHT ATTACK AUDIT"
);

const nestedPreflightAttackError =
  new Error(
    "Nested preflight attack."
  );

nestedPreflightAttackError.errors = {
  blockers: [
    "SOURCE_UPDATE_BLOCKED",
  ],

  preflight: {
    ready:
      false,

    branch:
      "main",

    server: {
      encryptedPassword:
        "PHASE4K_ENCRYPTED_PASSWORD",

      privateKey:
        "PHASE4K_PRIVATE_KEY",
    },

    context: {
      authorization:
        "PHASE4K_AUTHORIZATION",
    },

    project: {
      password:
        "PHASE4K_SECRET_PASSWORD",
    },

    nested: {
      deeper: {
        passphrase:
          "PHASE4K_PASSPHRASE",

        accessToken:
          "PHASE4K_ACCESS_TOKEN",

        clientSecret:
          "PHASE4K_CLIENT_SECRET",
      },
    },

    checks: {
      repository:
        true,

      fetch:
        true,
    },
  },
};

const nestedPreflightDiagnostics =
  projectDeploymentErrorDiagnostics(
    nestedPreflightAttackError
  );

console.log(
  JSON.stringify(
    nestedPreflightDiagnostics,
    null,
    2
  )
);

assert.equal(
  nestedPreflightDiagnostics.preflight.ready,
  false
);

pass(
  "Safe nested preflight ready state preserved"
);

assert.equal(
  nestedPreflightDiagnostics.preflight.branch,
  "main"
);

pass(
  "Safe nested preflight branch preserved"
);

assert.equal(
  nestedPreflightDiagnostics.preflight
    .checks.repository,
  true
);

pass(
  "Safe nested preflight checks preserved"
);

assertAbsentDeep(
  nestedPreflightDiagnostics,
  forbiddenKeys
);

pass(
  "Nested preflight sensitive keys rejected"
);

assertDoesNotContainValue(
  nestedPreflightDiagnostics,
  forbiddenValues
);

pass(
  "Nested preflight sensitive values rejected"
);

/* -------------------------------------------------------
 * ARRAY OBJECT GRAPH ATTACK
 * ----------------------------------------------------- */

printSection(
  "ARRAY OBJECT GRAPH ATTACK AUDIT"
);

const arrayAttackError =
  new Error(
    "Array diagnostic attack."
  );

arrayAttackError.errors = {
  blockers: [
    "SAFE_BLOCKER",

    {
      server: {
        encryptedPassword:
          "PHASE4K_ENCRYPTED_PASSWORD",
      },
    },

    {
      nested: {
        privateKey:
          "PHASE4K_PRIVATE_KEY",
      },
    },
  ],

  strategies: [
    "node",

    {
      context: {
        password:
          "PHASE4K_SECRET_PASSWORD",
      },
    },

    "python",
  ],
};

const arrayAttackDiagnostics =
  projectDeploymentErrorDiagnostics(
    arrayAttackError
  );

console.log(
  JSON.stringify(
    arrayAttackDiagnostics,
    null,
    2
  )
);

assertAbsentDeep(
  arrayAttackDiagnostics,
  forbiddenKeys
);

pass(
  "Sensitive keys inside diagnostic arrays rejected"
);

assertDoesNotContainValue(
  arrayAttackDiagnostics,
  forbiddenValues
);

pass(
  "Sensitive values inside diagnostic arrays rejected"
);

/* -------------------------------------------------------
 * CLASS INSTANCE ATTACK
 * ----------------------------------------------------- */

printSection(
  "CLASS INSTANCE ATTACK AUDIT"
);

class MaliciousServer {
  constructor() {
    this.encryptedPassword =
      "PHASE4K_ENCRYPTED_PASSWORD";

    this.privateKey =
      "PHASE4K_PRIVATE_KEY";
  }
}

const classAttackError =
  new Error(
    "Class instance attack."
  );

classAttackError.errors = {
  preflight: {
    ready:
      false,

    runtimeObject:
      new MaliciousServer(),
  },

  workingTree:
    new MaliciousServer(),
};

const classAttackDiagnostics =
  projectDeploymentErrorDiagnostics(
    classAttackError
  );

console.log(
  JSON.stringify(
    classAttackDiagnostics,
    null,
    2
  )
);

assertDoesNotContainValue(
  classAttackDiagnostics,
  forbiddenValues
);

pass(
  "Class instance diagnostic values rejected"
);

/* -------------------------------------------------------
 * STEP RUNNER FAILURE RECORDING BOUNDARY
 * ----------------------------------------------------- */

printSection(
  "STEP RUNNER FAILURE RECORDING BOUNDARY AUDIT"
);

const execution = {
  steps:
    [],

  addStep(
    step
  ) {
    this.steps.push(
      step
    );
  },
};

const stepRunner =
  new DeploymentStepRunner();

const stepFailure =
  new Error(
    "Controlled malicious build failure."
  );

stepFailure.statusCode =
  422;

stepFailure.exitCode =
  73;

stepFailure.timedOut =
  false;

stepFailure.stdout =
  "safe step stdout";

stepFailure.stderr =
  "safe step stderr";

stepFailure.errors = {
  exitCode:
    73,

  timedOut:
    false,

  stdout:
    "safe step stdout",

  stderr:
    "safe step stderr",

  preflight: {
    ready:
      false,

    server: {
      encryptedPassword:
        "PHASE4K_ENCRYPTED_PASSWORD",
    },

    context: {
      privateKey:
        "PHASE4K_PRIVATE_KEY",
    },
  },

  randomFutureObject: {
    password:
      "PHASE4K_SECRET_PASSWORD",
  },
};

let caughtError =
  null;

try {
  await stepRunner.run({
    execution,

    name:
      "BUILD",

    execute: async () => {
      throw stepFailure;
    },
  });
} catch (error) {
  caughtError =
    error;
}

assert.equal(
  caughtError,
  stepFailure
);

pass(
  "Step runner rethrows original deployment error"
);

assert.equal(
  execution.steps.length,
  1
);

pass(
  "Failed deployment step recorded"
);

const failedStep =
  execution.steps[0];

console.log(
  JSON.stringify(
    failedStep,
    null,
    2
  )
);

assert.equal(
  failedStep.name,
  "BUILD"
);

pass(
  "Failed step name preserved"
);

assert.equal(
  failedStep.status,
  "failed"
);

pass(
  "Failed step status preserved"
);

assert.equal(
  failedStep.error.statusCode,
  422
);

pass(
  "Failed step status code preserved"
);

assert.equal(
  failedStep.error.exitCode,
  73
);

pass(
  "Failed step exit code preserved"
);

assert.equal(
  failedStep.error.timedOut,
  false
);

pass(
  "Failed step timeout state preserved"
);

assert.equal(
  failedStep.error.stdout,
  "safe step stdout"
);

pass(
  "Failed step stdout preserved"
);

assert.equal(
  failedStep.error.stderr,
  "safe step stderr"
);

pass(
  "Failed step stderr preserved"
);

assertAbsentDeep(
  failedStep,
  forbiddenKeys
);

pass(
  "Failed step recording rejects sensitive keys"
);

assertDoesNotContainValue(
  failedStep,
  forbiddenValues
);

pass(
  "Failed step recording rejects sensitive values"
);

/* -------------------------------------------------------
 * FINAL AUDIT RESULT
 * ----------------------------------------------------- */

printSection(
  "PHASE 4K-B DIAGNOSTIC PROJECTION AUDIT PASSED"
);

console.log(
  "PHASE 4K-B FAILURE DIAGNOSTIC PROJECTION CONTRACT PASSED"
);
