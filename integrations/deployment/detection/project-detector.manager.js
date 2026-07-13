import deploymentStrategyRegistry from "../registry/deployment-strategy.registry.js";

import deploymentStrategies from "../deployment-strategies.js";

/* -------------------------------------------------------
 * PROJECT DETECTOR MANAGER
 * ----------------------------------------------------- */

class ProjectDetectorManager {
  constructor(
    registry,
    strategies
  ) {
    this.registry = registry;

    this.registerStrategies(
      strategies
    );
  }

  /* -------------------------------------------------------
   * REGISTER STRATEGIES
   * ----------------------------------------------------- */

  registerStrategies(
    strategies
  ) {
    this.registry.registerMany(
      strategies
    );
  }

  /* -------------------------------------------------------
   * RESOLVE
   * ----------------------------------------------------- */

  async resolve(context) {
    const strategies =
      this.registry.getStrategies();

    const results =
      await Promise.all(
        strategies.map(
          async (strategy) => ({
            strategy,

            detected:
              await strategy.detect(
                context
              ),
          })
        )
      );

    const detectedStrategies =
      results.filter(
        (result) =>
          result.detected === true
      );

    if (
      detectedStrategies.length === 0
    ) {
      const error =
        new Error(
          "Project deployment strategy could not be detected."
        );

      error.code =
        "PROJECT_DEPLOYMENT_STRATEGY_NOT_DETECTED";

      throw error;
    }

    if (
      detectedStrategies.length > 1
    ) {
      const error =
        new Error(
          "Multiple project deployment strategies were detected."
        );

      error.code =
        "PROJECT_DEPLOYMENT_STRATEGY_AMBIGUOUS";

      error.strategies =
        detectedStrategies.map(
          ({ strategy }) =>
            strategy.getName()
        );

      throw error;
    }

    return detectedStrategies[0]
      .strategy;
  }

  /* -------------------------------------------------------
   * DETECT
   * ----------------------------------------------------- */

  async detect(context) {
    const selectedStrategy =
      await this.resolve(
        context
      );

    try {
      return await selectedStrategy
        .inspect(
          context
        );
    } catch (inspectionError) {
      const error =
        new Error(
          "Project deployment strategy inspection failed."
        );

      error.code =
        "PROJECT_DEPLOYMENT_STRATEGY_INSPECTION_FAILED";

      error.strategy =
        selectedStrategy.getName();

      error.cause =
        inspectionError;

      throw error;
    }
  }
}

export {
  ProjectDetectorManager,
};

export default new ProjectDetectorManager(
  deploymentStrategyRegistry,
  deploymentStrategies
);