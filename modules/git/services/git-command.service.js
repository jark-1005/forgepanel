import sshManager from "../../../integrations/ssh/ssh.manager.js";

import AppError from "../../../utils/AppError.js";

class GitCommandService {
  /*
  -------------------------------------------------------
  EXECUTE GIT COMMAND
  -------------------------------------------------------
  */

  async execute(
    server,
    directory,
    command
  ) {
    const result =
      await sshManager.execute(
        server,
        [
          "cd",
          this.escape(directory),
          "&&",
          "git",
          command,
        ].join(" ")
      );

    return result;
  }

  /*
  -------------------------------------------------------
  EXECUTE OR THROW
  -------------------------------------------------------
  */

  async executeOrThrow(
    server,
    directory,
    command,
    message =
      "Git command failed."
  ) {
    const result =
      await this.execute(
        server,
        directory,
        command
      );

    if (!result.success) {
      throw new AppError(
        result.stderr ||
          result.stdout ||
          message,
        500
      );
    }

    return result;
  }

  /*
  -------------------------------------------------------
  CHECK GIT REPOSITORY
  -------------------------------------------------------
  */

  async isRepository(
    server,
    directory
  ) {
    const result =
      await this.execute(
        server,
        directory,
        "rev-parse --is-inside-work-tree"
      );

    return (
      result.success &&
      result.stdout.trim() ===
        "true"
    );
  }

  /*
  -------------------------------------------------------
  ESCAPE
  -------------------------------------------------------
  */

  escape(value) {
    return `'${String(
      value ?? ""
    ).replace(
      /'/g,
      `'\\''`
    )}'`;
  }
}

export default new GitCommandService();