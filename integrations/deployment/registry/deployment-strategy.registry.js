/* -------------------------------------------------------
 * DEPLOYMENT STRATEGY REGISTRY
 * ----------------------------------------------------- */

class DeploymentStrategyRegistry {
  constructor() {
    this.strategies =
      new Map();
  }

  /* -------------------------------------------------------
   * REQUIRED STRATEGY METHODS
   * ----------------------------------------------------- */

  getRequiredMethods() {
    return [
      "getName",
      "detect",
      "inspect",
      "installDependencies",
      "build",
    ];
  }

  /* -------------------------------------------------------
   * VALIDATE STRATEGY
   * ----------------------------------------------------- */

  validateStrategy(
    strategy
  ) {
    if (
      !strategy ||
      typeof strategy !== "object"
    ) {
      throw new TypeError(
        "Deployment strategy must be an object."
      );
    }

    const requiredMethods =
      this.getRequiredMethods();

    const missingMethods =
      requiredMethods.filter(
        (methodName) =>
          typeof strategy[
            methodName
          ] !== "function"
      );

    if (
      missingMethods.length > 0
    ) {
      throw new TypeError(
        [
          "Invalid deployment strategy.",
          "Missing methods:",
          missingMethods.join(", "),
        ].join(" ")
      );
    }

    const strategyName =
      strategy.getName();

    if (
      typeof strategyName !==
        "string" ||
      !strategyName.trim()
    ) {
      throw new TypeError(
        "Deployment strategy getName() must return a non-empty string."
      );
    }

    const normalizedName =
      strategyName.trim();

    if (
      !/^[a-z0-9][a-z0-9._-]*$/i.test(
        normalizedName
      )
    ) {
      throw new TypeError(
        "Deployment strategy name contains invalid characters."
      );
    }

    return normalizedName;
  }

  /* -------------------------------------------------------
   * REGISTER STRATEGY
   * ----------------------------------------------------- */

  register(
    strategy
  ) {
    const strategyName =
      this.validateStrategy(
        strategy
      );

    if (
      this.strategies.has(
        strategyName
      )
    ) {
      throw new TypeError(
        `Deployment strategy "${strategyName}" is already registered.`
      );
    }

    this.strategies.set(
      strategyName,
      strategy
    );

    return strategy;
  }

  /* -------------------------------------------------------
   * REGISTER STRATEGIES
   * ----------------------------------------------------- */

  registerMany(
    strategies
  ) {
    if (
      !Array.isArray(
        strategies
      )
    ) {
      throw new TypeError(
        "Deployment strategies must be an array."
      );
    }

    strategies.forEach(
      (strategy) => {
        this.register(
          strategy
        );
      }
    );

    return this.getStrategies();
  }

  /* -------------------------------------------------------
   * GET STRATEGIES
   * ----------------------------------------------------- */

  getStrategies() {
    return Array.from(
      this.strategies.values()
    );
  }

  /* -------------------------------------------------------
   * GET STRATEGY
   * ----------------------------------------------------- */

  getStrategy(
    name
  ) {
    const strategyName =
      String(
        name ?? ""
      ).trim();

    if (!strategyName) {
      return null;
    }

    return (
      this.strategies.get(
        strategyName
      ) ?? null
    );
  }

  /* -------------------------------------------------------
   * HAS STRATEGY
   * ----------------------------------------------------- */

  hasStrategy(
    name
  ) {
    const strategyName =
      String(
        name ?? ""
      ).trim();

    if (!strategyName) {
      return false;
    }

    return this.strategies.has(
      strategyName
    );
  }

  /* -------------------------------------------------------
   * CLEAR REGISTRY
   * ----------------------------------------------------- */

  clear() {
    this.strategies.clear();
  }

  /* -------------------------------------------------------
   * REGISTRY SIZE
   * ----------------------------------------------------- */

  size() {
    return this.strategies.size;
  }
}

export {
  DeploymentStrategyRegistry,
};

export default new DeploymentStrategyRegistry();