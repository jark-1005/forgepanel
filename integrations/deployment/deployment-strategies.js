import nodeDeploymentStrategy from "./strategies/node/node.deployment.strategy.js";

import pythonDeploymentStrategy from "./strategies/python/python.deployment.strategy.js";
import phpDeploymentStrategy from "./strategies/php/php.deployment.strategy.js";

/* -------------------------------------------------------
 * DEPLOYMENT STRATEGIES
 * ----------------------------------------------------- */

const deploymentStrategies = [
  nodeDeploymentStrategy,
  pythonDeploymentStrategy,
  phpDeploymentStrategy,
];

export default deploymentStrategies;
