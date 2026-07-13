import SSHKey from "../../models/SSHKey.js";

import crypto from "crypto";

import {
  decrypt,
} from "../../utils/crypto.js";

const ALGORITHM =
  "aes-256-gcm";

const SECRET =
  process.env.ENCRYPTION_KEY ||
  "change-this-in-production";

const KEY =
  crypto
    .createHash("sha256")
    .update(SECRET)
    .digest();

/*
-------------------------------------------------------
DECRYPT SSH PRIVATE KEY
-------------------------------------------------------
*/

function decryptPrivateKey(
  encryptedPrivateKey,
  encryptionIv,
  encryptionAuthTag
) {
  if (
    !encryptedPrivateKey ||
    !encryptionIv ||
    !encryptionAuthTag
  ) {
    throw new Error(
      "SSH private key encryption data is incomplete."
    );
  }

  const decipher =
    crypto.createDecipheriv(
      ALGORITHM,
      KEY,
      Buffer.from(
        encryptionIv,
        "hex"
      )
    );

  decipher.setAuthTag(
    Buffer.from(
      encryptionAuthTag,
      "hex"
    )
  );

  let decrypted =
    decipher.update(
      encryptedPrivateKey,
      "hex",
      "utf8"
    );

  decrypted +=
    decipher.final(
      "utf8"
    );

  return decrypted;
}

/*
-------------------------------------------------------
RESOLVE SSH CREDENTIALS
-------------------------------------------------------
*/

export async function resolveSSHCredentials(
  server
) {
  const raw =
    typeof server.toObject ===
    "function"
      ? server.toObject()
      : {
          ...server,
        };

  const resolved = {
    ...raw,
  };

  /*
  -------------------------------------------------------
  PASSWORD AUTHENTICATION
  -------------------------------------------------------
  */

  if (
    raw.authType ===
    "password"
  ) {
    if (
      !raw.encryptedPassword
    ) {
      throw new Error(
        "SSH password is required."
      );
    }

    resolved.password =
      decrypt(
        raw.encryptedPassword
      );
  }

  /*
  -------------------------------------------------------
  PRIVATE KEY AUTHENTICATION
  -------------------------------------------------------
  */

  if (
    raw.authType ===
    "privateKey"
  ) {
    if (!raw.sshKey) {
      throw new Error(
        "SSH key is required."
      );
    }

    const sshKey =
      await SSHKey
        .findOne({
          _id:
            raw.sshKey,

          isDeleted:
            false,
        })
        .select(
          [
            "+encryptedPrivateKey",
            "+encryptionIv",
            "+encryptionAuthTag",
          ].join(" ")
        );

    if (!sshKey) {
      throw new Error(
        "SSH key not found."
      );
    }

    resolved.privateKey =
      decryptPrivateKey(
        sshKey.encryptedPrivateKey,
        sshKey.encryptionIv,
        sshKey.encryptionAuthTag
      );

    if (
      raw.encryptedPassphrase
    ) {
      resolved.passphrase =
        decrypt(
          raw.encryptedPassphrase
        );
    }
  }

  /*
  -------------------------------------------------------
  REMOVE ENCRYPTED STORAGE FIELDS
  -------------------------------------------------------
  */

  delete resolved
    .encryptedPassword;

  delete resolved
    .encryptedPassphrase;

  return resolved;
}