import path from "node:path";
import { posix as pathPosix } from "node:path";

import sshManager from "../../ssh/ssh.manager.js";

/* -------------------------------------------------------
 * DEPLOYMENT CONTEXT
 * ----------------------------------------------------- */

class DeploymentContext {
  constructor(
    server,
    projectPath
  ) {
    if (!server) {
      throw new TypeError(
        "DeploymentContext requires a server."
      );
    }

    const normalizedProjectPath =
      this.normalizeProjectPath(
        projectPath
      );

    if (!normalizedProjectPath) {
      throw new TypeError(
        "DeploymentContext requires a project path."
      );
    }

    this.server = server;

    this.projectPath =
      normalizedProjectPath;
  }

  /* -------------------------------------------------------
   * NORMALIZE PROJECT PATH
   * ----------------------------------------------------- */

  normalizeProjectPath(
    projectPath
  ) {
    const value =
      String(
        projectPath ?? ""
      ).trim();

    if (!value) {
      return "";
    }

    const normalized =
      pathPosix.normalize(
        value.replaceAll("\\", "/")
      );

    if (
      !pathPosix.isAbsolute(
        normalized
      )
    ) {
      throw new TypeError(
        "Deployment project path must be absolute."
      );
    }

    return normalized;
  }

  /* -------------------------------------------------------
   * SHELL ESCAPE
   * ----------------------------------------------------- */

  shellEscape(value) {
    return `'${String(value).replace(
      /'/g,
      `'\\''`
    )}'`;
  }

  /* -------------------------------------------------------
   * RESOLVE PATH
   * ----------------------------------------------------- */

  resolvePath(
    relativePath = "."
  ) {
    const value =
      String(
        relativePath ?? ""
      ).trim();

    if (!value || value === ".") {
      return this.projectPath;
    }

    const normalizedInput =
      value.replaceAll("\\", "/");

    if (
      pathPosix.isAbsolute(
        normalizedInput
      )
    ) {
      throw new TypeError(
        "Deployment context paths must be relative."
      );
    }

    const resolvedPath =
      pathPosix.resolve(
        this.projectPath,
        normalizedInput
      );

    const relativeResolvedPath =
      pathPosix.relative(
        this.projectPath,
        resolvedPath
      );

    const outsideProject =
      relativeResolvedPath === ".." ||
      relativeResolvedPath.startsWith(
        "../"
      ) ||
      path.isAbsolute(
        relativeResolvedPath
      );

    if (outsideProject) {
      throw new TypeError(
        "Deployment context path escapes the project directory."
      );
    }

    return resolvedPath;
  }

  /* -------------------------------------------------------
   * EXECUTE
   * ----------------------------------------------------- */

  async execute(command) {
    return sshManager.execute(
      this.server,
      command
    );
  }

  /* -------------------------------------------------------
   * FILE EXISTS
   * ----------------------------------------------------- */

  async fileExists(
    relativePath
  ) {
    const resolvedPath =
      this.resolvePath(
        relativePath
      );

    const result =
      await this.execute(
        [
          "test",
          "-f",
          this.shellEscape(
            resolvedPath
          ),
        ].join(" ")
      );

    return result?.success === true;
  }

  /* -------------------------------------------------------
   * DIRECTORY EXISTS
   * ----------------------------------------------------- */

  async directoryExists(
    relativePath
  ) {
    const resolvedPath =
      this.resolvePath(
        relativePath
      );

    const result =
      await this.execute(
        [
          "test",
          "-d",
          this.shellEscape(
            resolvedPath
          ),
        ].join(" ")
      );

    return result?.success === true;
  }

  /* -------------------------------------------------------
   * READ FILE
   * ----------------------------------------------------- */

  async readFile(
    relativePath
  ) {
    const resolvedPath =
      this.resolvePath(
        relativePath
      );

    const result =
      await this.execute(
        [
          "cat",
          "--",
          this.shellEscape(
            resolvedPath
          ),
        ].join(" ")
      );

    return {
      success:
        result?.success === true,

      content:
        String(
          result?.stdout ?? ""
        ),

      stdout:
        String(
          result?.stdout ?? ""
        ),

      stderr:
        String(
          result?.stderr ?? ""
        ),

      exitCode:
        result?.exitCode ?? null,
    };
  }

  /* -------------------------------------------------------
   * FIND FILES
   * ----------------------------------------------------- */

  async findFiles(
    names,
    options = {}
  ) {
    const normalizedNames =
      Array.isArray(names)
        ? names
        : [names];

    const fileNames =
      normalizedNames
        .map(
          (name) =>
            String(
              name ?? ""
            ).trim()
        )
        .filter(Boolean);

    if (fileNames.length === 0) {
      return [];
    }

    const maxDepth =
      Number.isInteger(
        options.maxDepth
      ) &&
      options.maxDepth >= 0
        ? options.maxDepth
        : 1;

    const nameExpression =
      fileNames
        .map(
          (fileName) =>
            [
              "-name",
              this.shellEscape(
                fileName
              ),
            ].join(" ")
        )
        .join(" -o ");

    const command = [
      "find",
      this.shellEscape(
        this.projectPath
      ),
      "-maxdepth",
      String(maxDepth),
      "-type",
      "f",
      "\\(",
      nameExpression,
      "\\)",
      "-print",
    ].join(" ");

    const result =
      await this.execute(
        command
      );

    if (
      result?.success !== true
    ) {
      return [];
    }

    return String(
      result.stdout ?? ""
    )
      .split(/\r?\n/)
      .map(
        (filePath) =>
          filePath.trim()
      )
      .filter(Boolean)
      .map(
        (filePath) =>
          pathPosix.relative(
            this.projectPath,
            filePath
          )
      )
      .filter(
        (filePath) =>
          filePath &&
          filePath !== ".." &&
          !filePath.startsWith(
            "../"
          )
      );
  }

  /* -------------------------------------------------------
   * BINARY AVAILABLE
   * ----------------------------------------------------- */

  async binaryAvailable(
    binary
  ) {
    const binaryName =
      String(
        binary ?? ""
      ).trim();

    if (!binaryName) {
      return false;
    }

    if (
      !/^[a-zA-Z0-9._+-]+$/.test(
        binaryName
      )
    ) {
      throw new TypeError(
        "Invalid binary name."
      );
    }

    const result =
      await this.execute(
        [
          "command",
          "-v",
          this.shellEscape(
            binaryName
          ),
          ">/dev/null",
          "2>&1",
        ].join(" ")
      );

    return result?.success === true;
  }
}

export default DeploymentContext;