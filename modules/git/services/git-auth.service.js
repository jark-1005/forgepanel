import crypto from "crypto";

import gitCredentialRepository from "../../git-credentials/repositories/git-credentials.repository.js";

import gitEncryptionService from "../../git-credentials/services/git-encryption.service.js";

import sshManager from "../../../integrations/ssh/ssh.manager.js";

import SSHKey from "../../../models/SSHKey.js";

import AppError from "../../../utils/AppError.js";

import {
  shellEscape,
} from "../utils/git.utils.js";

class GitAuthService {
  /*
  -------------------------------------------------------
  RESOLVE CREDENTIAL
  -------------------------------------------------------
  */

  async resolveCredential(
    credentialId,
    currentUser
  ) {
    if (!credentialId) {
      return null;
    }

    const credential =
      await gitCredentialRepository.findByIdWithSecret(
        credentialId
      );

    if (!credential) {
      throw new AppError(
        "Git credential not found.",
        404
      );
    }

    if (
      credential.user.toString() !==
      currentUser._id.toString()
    ) {
      throw new AppError(
        "You do not have access to this Git credential.",
        403
      );
    }

    return credential;
  }

  /*
  -------------------------------------------------------
  EXECUTE GIT COMMAND
  -------------------------------------------------------
  */

async execute(
  server,
  credential,
  command,
  handlers = null
) {
  if (!credential) {
    return handlers
      ? sshManager.executeStream(
          server,
          command,
          handlers
        )
      : sshManager.execute(
          server,
          command
        );
  }

  if (
    credential.authType ===
    "token"
  ) {
    return this.executeWithToken(
      server,
      credential,
      command,
      handlers
    );
  }

  if (
    credential.authType ===
    "ssh"
  ) {
    return this.executeWithSSH(
      server,
      credential,
      command,
      handlers
    );
  }

  throw new AppError(
    "Unsupported Git authentication type.",
    400
  );
}

  /*
  -------------------------------------------------------
  EXECUTE WITH TOKEN
  -------------------------------------------------------
  */

  async executeWithToken(
    server,
    credential,
    command,
    handlers = null
  ) {
    const secret =
      gitEncryptionService.decrypt({
        encryptedSecret:
          credential.encryptedSecret,

        encryptionIv:
          credential.encryptionIv,

        encryptionAuthTag:
          credential.encryptionAuthTag,
      });

    const authId =
      crypto
        .randomBytes(16)
        .toString("hex");

    const authDirectory =
      `/tmp/forgepanel-git-${authId}`;

    const askPassPath =
      `${authDirectory}/askpass.sh`;

    let authCreated =
      false;

    try {
      /*
      -------------------------------------------------------
      CREATE AUTH DIRECTORY
      -------------------------------------------------------
      */

      const createResult =
        await sshManager.execute(
          server,
          [
            "mkdir",
            "-p",

            shellEscape(
              authDirectory
            ),

            "&&",

            "chmod",
            "700",

            shellEscape(
              authDirectory
            ),
          ].join(" ")
        );

      if (!createResult.success) {
        throw new AppError(
          "Unable to create temporary Git authentication directory.",
          500
        );
      }

      authCreated =
        true;

      /*
      -------------------------------------------------------
      BUILD ASKPASS SCRIPT
      -------------------------------------------------------
      */

      const username =
        credential.username ||
        this.getProviderUsername(
          credential.provider
        );

      const script = [
        "#!/bin/sh",

        'case "$1" in',

        '*Username*)',

        `printf '%s\\n' ${shellEscape(
          username
        )}`,

        ";;",

        '*Password*)',

        `printf '%s\\n' ${shellEscape(
          secret
        )}`,

        ";;",

        "*)",

        "exit 1",

        ";;",

        "esac",
      ].join("\n");

      /*
      -------------------------------------------------------
      WRITE ASKPASS SCRIPT
      -------------------------------------------------------
      */

      const encodedScript =
        Buffer.from(
          script,
          "utf8"
        ).toString(
          "base64"
        );

      const writeResult =
        await sshManager.execute(
          server,
          [
            "printf",
            "'%s'",

            shellEscape(
              encodedScript
            ),

            "|",

            "base64",
            "-d",

            ">",

            shellEscape(
              askPassPath
            ),

            "&&",

            "chmod",
            "700",

            shellEscape(
              askPassPath
            ),
          ].join(" ")
        );

      if (!writeResult.success) {
        throw new AppError(
          "Unable to create temporary Git authentication helper.",
          500
        );
      }

      /*
      -------------------------------------------------------
      EXECUTE AUTHENTICATED GIT COMMAND
      -------------------------------------------------------
      */

      const authenticatedCommand = [
        "GIT_TERMINAL_PROMPT=0",

        `GIT_ASKPASS=${shellEscape(
          askPassPath
        )}`,

        command,
      ].join(" ");

     const result =
  handlers
    ? await sshManager.executeStream(
        server,
        authenticatedCommand,
        handlers
      )
    : await sshManager.execute(
        server,
        authenticatedCommand
      );
      await gitCredentialRepository.markUsed(
        credential._id
      );

      return this.sanitizeResult(
        result,
        secret
      );
    } finally {
      /*
      -------------------------------------------------------
      REMOVE AUTH DIRECTORY
      -------------------------------------------------------
      */

      if (authCreated) {
        try {
          await sshManager.execute(
            server,
            [
              "rm",
              "-rf",
              "--",

              shellEscape(
                authDirectory
              ),
            ].join(" ")
          );
        } catch (error) {
          console.error(
            `Failed to remove temporary Git auth directory ${authDirectory}:`,
            error
          );
        }
      }
    }
  }

  /*
  -------------------------------------------------------
  EXECUTE WITH SSH KEY
  -------------------------------------------------------
  */

  async executeWithSSH(
    server,
    credential,
    command,
    handlers = null
  ) {
    if (!credential.sshKey) {
      throw new AppError(
        "SSH key is not configured for this Git credential.",
        400
      );
    }

    const sshKey =
      await SSHKey.findOne({
        _id:
          credential.sshKey,

        isDeleted:
          false,
      }).select(
        "+encryptedPrivateKey +encryptionIv +encryptionAuthTag"
      );

    if (!sshKey) {
      throw new AppError(
        "Git SSH key not found.",
        404
      );
    }

    /*
    -------------------------------------------------------
    VERIFY SSH KEY OWNERSHIP
    -------------------------------------------------------
    */

    if (
      sshKey.createdBy.toString() !==
      credential.user.toString()
    ) {
      throw new AppError(
        "Git SSH key does not belong to the credential owner.",
        403
      );
    }

    const privateKey =
      this.resolveSSHPrivateKey(
        sshKey
      );

    const authId =
      crypto
        .randomBytes(16)
        .toString("hex");

    const authDirectory =
      `/tmp/forgepanel-git-${authId}`;

    const keyPath =
      `${authDirectory}/git_key`;

    let authCreated =
      false;

    try {
      /*
      -------------------------------------------------------
      CREATE AUTH DIRECTORY
      -------------------------------------------------------
      */

      const createResult =
        await sshManager.execute(
          server,
          [
            "mkdir",
            "-p",

            shellEscape(
              authDirectory
            ),

            "&&",

            "chmod",
            "700",

            shellEscape(
              authDirectory
            ),
          ].join(" ")
        );

      if (!createResult.success) {
        throw new AppError(
          "Unable to create temporary Git SSH directory.",
          500
        );
      }

      authCreated =
        true;

      /*
      -------------------------------------------------------
      WRITE PRIVATE KEY
      -------------------------------------------------------
      */

      const encodedKey =
        Buffer.from(
          privateKey,
          "utf8"
        ).toString(
          "base64"
        );

      const writeResult =
        await sshManager.execute(
          server,
          [
            "printf",
            "'%s'",

            shellEscape(
              encodedKey
            ),

            "|",

            "base64",
            "-d",

            ">",

            shellEscape(
              keyPath
            ),

            "&&",

            "chmod",
            "600",

            shellEscape(
              keyPath
            ),
          ].join(" ")
        );

      if (!writeResult.success) {
        throw new AppError(
          "Unable to create temporary Git SSH key.",
          500
        );
      }

      /*
      -------------------------------------------------------
      BUILD GIT SSH COMMAND
      -------------------------------------------------------
      */

      const gitSSHCommand = [
        "ssh",

        "-i",

        keyPath,

        "-o",

        "IdentitiesOnly=yes",

        "-o",

        "BatchMode=yes",

        "-o",

        "StrictHostKeyChecking=accept-new",
      ].join(" ");

      const authenticatedCommand = [
        `GIT_SSH_COMMAND=${shellEscape(
          gitSSHCommand
        )}`,

        "GIT_TERMINAL_PROMPT=0",

        command,
      ].join(" ");

      /*
      -------------------------------------------------------
      EXECUTE
      -------------------------------------------------------
      */

    const result =
  handlers
    ? await sshManager.executeStream(
        server,
        authenticatedCommand,
        handlers
      )
    : await sshManager.execute(
        server,
        authenticatedCommand
      );

      await gitCredentialRepository.markUsed(
        credential._id
      );

      await SSHKey.findByIdAndUpdate(
        sshKey._id,
        {
          $set: {
            lastUsedAt:
              new Date(),
          },
        }
      );

      return this.sanitizeResult(
        result,
        privateKey
      );
    } finally {
      /*
      -------------------------------------------------------
      REMOVE TEMPORARY KEY
      -------------------------------------------------------
      */

      if (authCreated) {
        try {
          await sshManager.execute(
            server,
            [
              "rm",
              "-rf",
              "--",

              shellEscape(
                authDirectory
              ),
            ].join(" ")
          );
        } catch (error) {
          console.error(
            `Failed to remove temporary Git SSH auth directory ${authDirectory}:`,
            error
          );
        }
      }
    }
  }

  /*
  -------------------------------------------------------
  RESOLVE SSH PRIVATE KEY
  -------------------------------------------------------
  */

  resolveSSHPrivateKey(
    sshKey
  ) {
    if (
      !sshKey.encryptedPrivateKey ||
      !sshKey.encryptionIv ||
      !sshKey.encryptionAuthTag
    ) {
      throw new AppError(
        "SSH private key encryption data is unavailable.",
        500
      );
    }

    return gitEncryptionService.decrypt({
      encryptedSecret:
        sshKey.encryptedPrivateKey,

      encryptionIv:
        sshKey.encryptionIv,

      encryptionAuthTag:
        sshKey.encryptionAuthTag,
    });
  }

  /*
  -------------------------------------------------------
  PROVIDER USERNAME
  -------------------------------------------------------
  */

  getProviderUsername(
    provider
  ) {
    switch (provider) {
      case "github":
        return "x-access-token";

      case "gitlab":
        return "oauth2";

      case "bitbucket":
        return "x-token-auth";

      default:
        return "git";
    }
  }

  /*
  -------------------------------------------------------
  SANITIZE COMMAND RESULT
  -------------------------------------------------------
  */

  sanitizeResult(
    result,
    secret
  ) {
    if (!result) {
      return result;
    }

    const sanitize = (
      value
    ) => {
      if (
        typeof value !==
        "string"
      ) {
        return value;
      }

      if (!secret) {
        return value;
      }

      return value
        .split(secret)
        .join(
          "[REDACTED]"
        );
    };

    return {
      ...result,

      stdout:
        sanitize(
          result.stdout
        ),

      stderr:
        sanitize(
          result.stderr
        ),

      command:
        sanitize(
          result.command
        ),
    };
  }
}

export default new GitAuthService();