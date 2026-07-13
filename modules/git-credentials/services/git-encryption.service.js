import crypto from "crypto";

import AppError from "../../../utils/AppError.js";

class GitEncryptionService {
  getEncryptionKey() {
    const secret =
      process.env
        .GIT_CREDENTIAL_ENCRYPTION_KEY;

    if (!secret) {
      throw new AppError(
        "Git credential encryption key is not configured.",
        500
      );
    }

    return crypto
      .createHash("sha256")
      .update(secret)
      .digest();
  }

  encrypt(secret) {
    if (
      typeof secret !== "string" ||
      !secret
    ) {
      throw new AppError(
        "Git credential secret is required.",
        400
      );
    }

    const key =
      this.getEncryptionKey();

    const encryptionIv =
      crypto.randomBytes(12);

    const cipher =
      crypto.createCipheriv(
        "aes-256-gcm",
        key,
        encryptionIv
      );

    const encryptedSecret =
      Buffer.concat([
        cipher.update(
          secret,
          "utf8"
        ),

        cipher.final(),
      ]);

    const encryptionAuthTag =
      cipher.getAuthTag();

    return {
      encryptedSecret:
        encryptedSecret.toString(
          "base64"
        ),

      encryptionIv:
        encryptionIv.toString(
          "base64"
        ),

      encryptionAuthTag:
        encryptionAuthTag.toString(
          "base64"
        ),
    };
  }

  decrypt({
    encryptedSecret,
    encryptionIv,
    encryptionAuthTag,
  }) {
    if (
      !encryptedSecret ||
      !encryptionIv ||
      !encryptionAuthTag
    ) {
      throw new AppError(
        "Git credential encryption data is incomplete.",
        500
      );
    }

    try {
      const key =
        this.getEncryptionKey();

      const decipher =
        crypto.createDecipheriv(
          "aes-256-gcm",
          key,
          Buffer.from(
            encryptionIv,
            "base64"
          )
        );

      decipher.setAuthTag(
        Buffer.from(
          encryptionAuthTag,
          "base64"
        )
      );

      const decrypted =
        Buffer.concat([
          decipher.update(
            Buffer.from(
              encryptedSecret,
              "base64"
            )
          ),

          decipher.final(),
        ]);

      return decrypted.toString(
        "utf8"
      );
    } catch {
      throw new AppError(
        "Unable to decrypt Git credential.",
        500
      );
    }
  }
}

export default new GitEncryptionService();