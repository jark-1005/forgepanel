import phpDeploymentStrategy from "./integrations/deployment/strategies/php/php.deployment.strategy.js";

import deploymentStrategies from "./integrations/deployment/deployment-strategies.js";

function assert(
  condition,
  message
) {
  if (!condition) {
    throw new Error(
      `PHP RUNTIME ASSERTION FAILED: ${message}`
    );
  }

  console.log(
    `PASS: ${message}`
  );
}

const phpFiles =
  new Map([
    [
      "composer.json",
      JSON.stringify({
        name:
          "forgepanel/php-audit",

        type:
          "project",
      }),
    ],
  ]);

const phpContext = {
  projectPath:
    "/tmp/forgepanel-php-audit",

  server: {
    _id:
      "php-audit-server",
  },

  async fileExists(
    file
  ) {
    return phpFiles.has(
      file
    );
  },

  async readFile(
    file
  ) {
    if (
      !phpFiles.has(
        file
      )
    ) {
      return {
        success:
          false,
      };
    }

    return {
      success:
        true,

      content:
        phpFiles.get(
          file
        ),
    };
  },
};

const nonPhpContext = {
  ...phpContext,

  async fileExists() {
    return false;
  },
};

assert(
  phpDeploymentStrategy.getName() ===
    "php",
  "PHP strategy runtime name resolves to php"
);

assert(
  await phpDeploymentStrategy.detect(
    phpContext
  ) ===
    true,
  "PHP strategy detects composer.json project"
);

assert(
  await phpDeploymentStrategy.detect(
    nonPhpContext
  ) ===
    false,
  "PHP strategy rejects project without composer.json"
);

const buildResult =
  await phpDeploymentStrategy.build(
    phpContext
  );

assert(
  buildResult.success ===
    true,
  "PHP generic build contract succeeds"
);

assert(
  buildResult.skipped ===
    true,
  "PHP generic build contract is skipped"
);

assert(
  buildResult.strategy ===
    "php",
  "PHP build result preserves strategy identity"
);

assert(
  buildResult.runtime ===
    "php",
  "PHP build result preserves runtime identity"
);

assert(
  buildResult.build
    ?.supported ===
    false,
  "PHP build result marks generic build unsupported"
);

assert(
  deploymentStrategies.some(
    (strategy) =>
      strategy.getName() ===
      "php"
  ),
  "Central deployment strategy collection contains PHP"
);

const strategyNames =
  deploymentStrategies.map(
    (strategy) =>
      strategy.getName()
  );

assert(
  new Set(
    strategyNames
  ).size ===
    strategyNames.length,
  "Deployment strategy names remain unique"
);

assert(
  strategyNames.includes(
    "node"
  ),
  "Node strategy remains registered"
);

assert(
  strategyNames.includes(
    "python"
  ),
  "Python strategy remains registered"
);

assert(
  strategyNames.includes(
    "php"
  ),
  "PHP strategy is registered"
);

console.log("");
console.log(
  "============================================================"
);
console.log(
  "=== PHP DEPLOYMENT STRATEGY RUNTIME CONTRACT PASSED ==="
);
console.log(
  "============================================================"
);
