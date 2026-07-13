import mongoose from "mongoose";

const gitCredentialSchema =
  new mongoose.Schema(
    {
      /*
      -------------------------------------------------------
      OWNER
      -------------------------------------------------------
      */

      user: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref:
          "User",

        required:
          true,

        index:
          true,
      },

      /*
      -------------------------------------------------------
      CREDENTIAL DETAILS
      -------------------------------------------------------
      */

      name: {
        type:
          String,

        required:
          true,

        trim:
          true,

        maxlength:
          100,
      },

      provider: {
        type:
          String,

        enum: [
          "github",
          "gitlab",
          "bitbucket",
          "custom",
        ],

        required:
          true,

        index:
          true,
      },

      authType: {
        type:
          String,

        enum: [
          "token",
          "ssh",
        ],

        default:
          "token",

        required:
          true,
      },

      username: {
        type:
          String,

        trim:
          true,

        default:
          "",
      },

      /*
      -------------------------------------------------------
      ENCRYPTED TOKEN
      -------------------------------------------------------
      */

      encryptedSecret: {
        type:
          String,

        default:
          null,

        select:
          false,
      },

      encryptionIv: {
        type:
          String,

        default:
          null,

        select:
          false,
      },

      encryptionAuthTag: {
        type:
          String,

        default:
          null,

        select:
          false,
      },

      /*
      -------------------------------------------------------
      SSH KEY
      -------------------------------------------------------
      */

      sshKey: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref:
          "SSHKey",

        default:
          null,
      },

      /*
      -------------------------------------------------------
      DEFAULT CREDENTIAL
      -------------------------------------------------------
      */

      isDefault: {
        type:
          Boolean,

        default:
          false,
      },

      /*
      -------------------------------------------------------
      USAGE
      -------------------------------------------------------
      */

      lastUsedAt: {
        type:
          Date,

        default:
          null,
      },

      /*
      -------------------------------------------------------
      SOFT DELETE
      -------------------------------------------------------
      */

      isDeleted: {
        type:
          Boolean,

        default:
          false,

        index:
          true,
      },

      deletedAt: {
        type:
          Date,

        default:
          null,
      },
    },
    {
      timestamps:
        true,

      versionKey:
        false,
    }
  );

/*
-------------------------------------------------------
TOKEN / SSH VALIDATION
-------------------------------------------------------
*/

gitCredentialSchema.pre(
  "validate",
  function () {
    if (
      this.authType ===
      "token"
    ) {
      if (
        !this.encryptedSecret ||
        !this.encryptionIv ||
        !this.encryptionAuthTag
      ) {
        throw new Error(
          "Encrypted Git token information is required for token authentication."
        );
      }

      this.sshKey =
        null;
    }

    if (
      this.authType ===
      "ssh"
    ) {
      if (!this.sshKey) {
        throw new Error(
          "SSH key is required for Git SSH authentication."
        );
      }

      this.encryptedSecret =
        null;

      this.encryptionIv =
        null;

      this.encryptionAuthTag =
        null;
    }
  }
);

/*
-------------------------------------------------------
INDEXES
-------------------------------------------------------
*/

gitCredentialSchema.index({
  user:
    1,

  provider:
    1,

  isDeleted:
    1,
});

gitCredentialSchema.index({
  user:
    1,

  name:
    1,

  isDeleted:
    1,
});

gitCredentialSchema.index({
  user:
    1,

  provider:
    1,

  isDefault:
    1,

  isDeleted:
    1,
});

gitCredentialSchema.index({
  sshKey:
    1,
});

/*
-------------------------------------------------------
SAFE JSON
-------------------------------------------------------
*/

gitCredentialSchema.set(
  "toJSON",
  {
    transform(
      doc,
      ret
    ) {
      delete ret.encryptedSecret;

      delete ret.encryptionIv;

      delete ret.encryptionAuthTag;

      return ret;
    },
  }
);

export default mongoose.model(
  "GitCredential",
  gitCredentialSchema
);