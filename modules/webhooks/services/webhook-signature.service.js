import crypto from "crypto";

import AppError from "../../../utils/AppError.js";

import WEBHOOK_CONSTANTS from "../constants/webhooks.constants.js";

class WebhookSignatureService {
  /*
  -------------------------------------------------------
  TIMING SAFE COMPARE
  -------------------------------------------------------
  */

  safeCompare(
    first,
    second
  ) {
    if (
      typeof first !==
        "string" ||
      typeof second !==
        "string"
    ) {
      return false;
    }

    const firstBuffer =
      Buffer.from(first);

    const secondBuffer =
      Buffer.from(second);

    if (
      firstBuffer.length !==
      secondBuffer.length
    ) {
      return false;
    }

    return crypto.timingSafeEqual(
      firstBuffer,
      secondBuffer
    );
  }

  /*
  -------------------------------------------------------
  VERIFY GITHUB
  -------------------------------------------------------
  */

  verifyGitHub(
    rawBody,
    signature,
    secret
  ) {
    if (
      !signature ||
      !secret
    ) {
      throw new AppError(
        "GitHub webhook signature is missing.",
        401
      );
    }

    const expectedSignature =
      `sha256=${crypto
        .createHmac(
          "sha256",
          secret
        )
        .update(rawBody)
        .digest("hex")}`;

    if (
      !this.safeCompare(
        signature,
        expectedSignature
      )
    ) {
      throw new AppError(
        "Invalid GitHub webhook signature.",
        401
      );
    }

    return true;
  }

  /*
  -------------------------------------------------------
  VERIFY GITLAB
  -------------------------------------------------------
  */

  verifyGitLab(
    token,
    secret
  ) {
    if (
      !token ||
      !secret
    ) {
      throw new AppError(
        "GitLab webhook token is missing.",
        401
      );
    }

    if (
      !this.safeCompare(
        token,
        secret
      )
    ) {
      throw new AppError(
        "Invalid GitLab webhook token.",
        401
      );
    }

    return true;
  }

  /*
  -------------------------------------------------------
  VERIFY PROVIDER
  -------------------------------------------------------
  */

  verify({
    provider,
    rawBody,
    headers,
    secret,
  }) {
    switch (provider) {
      case WEBHOOK_CONSTANTS
        .PROVIDERS
        .GITHUB:
        return this.verifyGitHub(
          rawBody,
          headers[
            WEBHOOK_CONSTANTS
              .HEADERS
              .GITHUB_SIGNATURE
          ],
          secret
        );

      case WEBHOOK_CONSTANTS
        .PROVIDERS
        .GITLAB:
        return this.verifyGitLab(
          headers[
            WEBHOOK_CONSTANTS
              .HEADERS
              .GITLAB_TOKEN
          ],
          secret
        );

      case WEBHOOK_CONSTANTS
        .PROVIDERS
        .BITBUCKET:
        return true;

      default:
        throw new AppError(
          "Unsupported webhook provider.",
          400
        );
    }
  }
}

export default new WebhookSignatureService();