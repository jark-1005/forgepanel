/* -------------------------------------------------------
 * PYTHON TOOLCHAIN MANAGER
 * ----------------------------------------------------- */

class PythonToolchainManager {
  /* -------------------------------------------------------
   * GET CANDIDATE BINARIES
   * ----------------------------------------------------- */

  getCandidateBinaries() {
    return [
      "python3",
      "python",
      "python3.13",
      "python3.12",
      "python3.11",
      "python3.10",
    ];
  }

  /* -------------------------------------------------------
   * GET UNIQUE CANDIDATES
   * ----------------------------------------------------- */

  getUniqueCandidates() {
    return Array.from(
      new Set(
        this.getCandidateBinaries()
      )
    );
  }

  /* -------------------------------------------------------
   * PROBE BINARY
   * ----------------------------------------------------- */

  async probeBinary(
    context,
    binary
  ) {
    const available =
      await context.binaryAvailable(
        binary
      );

    if (!available) {
      return {
        binary,
        available: false,
        executable: null,
        version: null,
        venv: false,
        ensurepip: false,
        deploymentCapable: false,
      };
    }

    const escapedBinary =
      context.shellEscape(
        binary
      );

    const metadataResult =
      await context.execute(
        [
          escapedBinary,
          "-c",
          context.shellEscape(
            [
              "import sys",
              "print(sys.executable)",
              "print('.'.join(map(str, sys.version_info[:3])))",
            ].join("; ")
          ),
        ].join(" ")
      );

    const metadataLines =
      String(
        metadataResult?.stdout ?? ""
      )
        .split(/\r?\n/)
        .map(
          (line) =>
            line.trim()
        )
        .filter(Boolean);

    const executable =
      metadataResult?.success === true
        ? metadataLines[0] ?? null
        : null;

    const version =
      metadataResult?.success === true
        ? metadataLines[1] ?? null
        : null;

    const venvResult =
      await context.execute(
        [
          escapedBinary,
          "-c",
          context.shellEscape(
            "import venv"
          ),
        ].join(" ")
      );

    const ensurepipResult =
      await context.execute(
        [
          escapedBinary,
          "-c",
          context.shellEscape(
            "import ensurepip"
          ),
        ].join(" ")
      );

    const venv =
      venvResult?.success === true;

    const ensurepip =
      ensurepipResult?.success === true;

    return {
      binary,
      available: true,
      executable,
      version,
      venv,
      ensurepip,
      deploymentCapable:
        Boolean(
          executable &&
          version &&
          venv &&
          ensurepip
        ),
    };
  }

  /* -------------------------------------------------------
   * DISCOVER
   * ----------------------------------------------------- */

  async discover(context) {
    const candidates =
      this.getUniqueCandidates();

    const results = [];

    const seenExecutables =
      new Set();

    for (
      const binary of candidates
    ) {
      const result =
        await this.probeBinary(
          context,
          binary
        );

      if (
        result.executable &&
        seenExecutables.has(
          result.executable
        )
      ) {
        continue;
      }

      if (result.executable) {
        seenExecutables.add(
          result.executable
        );
      }

      results.push(
        result
      );
    }

    return results;
  }

  /* -------------------------------------------------------
   * RESOLVE DEPLOYMENT TOOLCHAIN
   * ----------------------------------------------------- */

  async resolveDeploymentToolchain(
    context
  ) {
    const toolchains =
      await this.discover(
        context
      );

    const selected =
      toolchains.find(
        (toolchain) =>
          toolchain
            .deploymentCapable ===
          true
      );

    return {
      detected:
        Boolean(selected),

      selected:
        selected ?? null,

      toolchains,
    };
  }
}

export {
  PythonToolchainManager,
};

export default new PythonToolchainManager();