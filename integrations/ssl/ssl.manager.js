import sshManager from "../ssh/ssh.manager.js";

import {
  buildCertbotIssueCommand,
  buildCertbotRenewCommand,
  buildCertbotRevokeCommand,
  buildCertbotDeleteCommand,
  buildCertificateMetadataCommand,
  buildCertificatePaths,
  shellQuote,
} from "../../modules/ssl/helpers/ssl.helpers.js";

/*
|--------------------------------------------------------------------------
| SSL MANAGER ERROR
|--------------------------------------------------------------------------
*/

export class SSLManagerError extends Error {
  constructor(
    message,
    code = "SSL_MANAGER_ERROR",
    details = null
  ) {
    super(message);

    this.name = "SSLManagerError";
    this.code = code;
    this.details = details;
  }
}

/*
|--------------------------------------------------------------------------
| REQUIRE COMMAND SUCCESS
|--------------------------------------------------------------------------
*/

function requireSuccess(
  result,
  message,
  code
) {
  if (!result?.success) {
    throw new SSLManagerError(
      result?.stderr ||
        result?.stdout ||
        message,
      code,
      {
        exitCode:
          result?.code ?? null,

        stdout:
          result?.stdout ?? "",

        stderr:
          result?.stderr ?? "",

        duration:
          result?.duration ?? null,
      }
    );
  }

  return result;
}

/*
|--------------------------------------------------------------------------
| SSL MANAGER
|--------------------------------------------------------------------------
*/

class SSLManager {
  /*
  |--------------------------------------------------------------------------
  | CHECK CERTBOT
  |--------------------------------------------------------------------------
  */

  async checkCertbot(
    server
  ) {
    const result =
      await sshManager.execute(
        server,
        "command -v certbot >/dev/null 2>&1 && certbot --version"
      );

    return {
      installed:
        result.success,

      version:
        result.success
          ? result.stdout
          : null,

      error:
        result.success
          ? null
          : (
              result.stderr ||
              "Certbot is not installed."
            ),
    };
  }

  /*
  |--------------------------------------------------------------------------
  | CHECK NGINX
  |--------------------------------------------------------------------------
  */

  async checkNginx(
    server
  ) {
    const result =
      await sshManager.execute(
        server,
        "command -v nginx >/dev/null 2>&1 && nginx -v"
      );

    return {
      installed:
        result.success,

      version:
        result.success
          ? (
              result.stderr ||
              result.stdout
            )
          : null,

      error:
        result.success
          ? null
          : (
              result.stderr ||
              "Nginx is not installed."
            ),
    };
  }

  /*
  |--------------------------------------------------------------------------
  | TEST NGINX CONFIG
  |--------------------------------------------------------------------------
  */

  async testNginx(
    server
  ) {
    const result =
      await sshManager.execute(
        server,
        "sudo -n nginx -t"
      );

    return requireSuccess(
      result,
      "Nginx configuration test failed.",
      "NGINX_CONFIG_TEST_FAILED"
    );
  }

  /*
  |--------------------------------------------------------------------------
  | RELOAD NGINX
  |--------------------------------------------------------------------------
  */

  async reloadNginx(
    server
  ) {
    const result =
      await sshManager.execute(
        server,
        "sudo -n systemctl reload nginx"
      );

    return requireSuccess(
      result,
      "Nginx reload failed.",
      "NGINX_RELOAD_FAILED"
    );
  }

  /*
  |--------------------------------------------------------------------------
  | ISSUE CERTIFICATE
  |--------------------------------------------------------------------------
  */

  async issueCertificate(
    server,
    {
      domain,
      email,
    }
  ) {
    const command =
      buildCertbotIssueCommand({
        domain,
        email,
      }).replace(
        /^sudo /,
        "sudo -n "
      );

    const result =
      await sshManager.execute(
        server,
        command
      );

    return requireSuccess(
      result,
      "Certificate issuance failed.",
      "CERTIFICATE_ISSUE_FAILED"
    );
  }

  /*
  |--------------------------------------------------------------------------
  | RENEW CERTIFICATE
  |--------------------------------------------------------------------------
  */

  async renewCertificate(
    server,
    {
      domain,
    }
  ) {
    const command =
      buildCertbotRenewCommand({
        domain,
      }).replace(
        /^sudo /,
        "sudo -n "
      );

    const result =
      await sshManager.execute(
        server,
        command
      );

    return requireSuccess(
      result,
      "Certificate renewal failed.",
      "CERTIFICATE_RENEW_FAILED"
    );
  }

  /*
  |--------------------------------------------------------------------------
  | REVOKE CERTIFICATE
  |--------------------------------------------------------------------------
  */

  async revokeCertificate(
    server,
    {
      domain,
    }
  ) {
    const command =
      buildCertbotRevokeCommand({
        domain,
      }).replace(
        /^sudo /,
        "sudo -n "
      );

    const result =
      await sshManager.execute(
        server,
        command
      );

    return requireSuccess(
      result,
      "Certificate revocation failed.",
      "CERTIFICATE_REVOKE_FAILED"
    );
  }

  /*
  |--------------------------------------------------------------------------
  | DELETE CERTIFICATE LINEAGE
  |--------------------------------------------------------------------------
  */

  async deleteCertificate(
    server,
    {
      domain,
    }
  ) {
    const command =
      buildCertbotDeleteCommand({
        domain,
      }).replace(
        /^sudo /,
        "sudo -n "
      );

    const result =
      await sshManager.execute(
        server,
        command
      );

    return requireSuccess(
      result,
      "Certificate lineage deletion failed.",
      "CERTIFICATE_DELETE_FAILED"
    );
  }

  /*
  |--------------------------------------------------------------------------
  | CERTIFICATE EXISTS
  |--------------------------------------------------------------------------
  */

  async certificateExists(
    server,
    {
      domain,
    }
  ) {
    const paths =
      buildCertificatePaths(
        domain
      );

    const command = [
      "sudo",
      "-n",
      "test",
      "-f",
      shellQuote(
        paths.certificatePath
      ),
      "&&",
      "sudo",
      "-n",
      "test",
      "-f",
      shellQuote(
        paths.privateKeyPath
      ),
      "&&",
      "sudo",
      "-n",
      "test",
      "-f",
      shellQuote(
        paths.fullChainPath
      ),
    ].join(" ");

    const result =
      await sshManager.execute(
        server,
        command
      );

    return result.success;
  }

  /*
  |--------------------------------------------------------------------------
  | READ CERTIFICATE METADATA
  |--------------------------------------------------------------------------
  */

  async readCertificateMetadata(
    server,
    {
      domain,
    }
  ) {
    const command =
      buildCertificateMetadataCommand({
        domain,
      }).replace(
        /^sudo /,
        "sudo -n "
      );

    const result =
      await sshManager.execute(
        server,
        command
      );

    return requireSuccess(
      result,
      "Unable to read certificate metadata.",
      "CERTIFICATE_METADATA_FAILED"
    );
  }

  /*
  |--------------------------------------------------------------------------
  | VERIFY HTTPS NGINX CONFIG
  |--------------------------------------------------------------------------
  |
  | This does not make a public HTTPS request.
  |
  | It verifies that Nginx's rendered configuration contains the certificate
  | lineage paths expected for the persisted domain.
  |
  */

  async verifyNginxSslConfig(
    server,
    {
      domain,
    }
  ) {
    const paths =
      buildCertificatePaths(
        domain
      );

    const fullChain =
      shellQuote(
        paths.fullChainPath
      );

    const privateKey =
      shellQuote(
        paths.privateKeyPath
      );

    const command = [
      "sudo -n nginx -T 2>/dev/null",
      "|",
      "grep -F --",
      fullChain,
      ">/dev/null",
      "&&",
      "sudo -n nginx -T 2>/dev/null",
      "|",
      "grep -F --",
      privateKey,
      ">/dev/null",
    ].join(" ");

    const result =
      await sshManager.execute(
        server,
        command
      );

    return result.success;
  }
}

export default new SSLManager();