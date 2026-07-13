import mongoose from "mongoose";

const sshKeySchema =
  new mongoose.Schema(
    {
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

      publicKey: {
        type:
          String,

        required:
          true,
      },

      encryptedPrivateKey: {
        type:
          String,

        required:
          true,

        select:
          false,
      },

      encryptionIv: {
        type:
          String,

        required:
          true,

        select:
          false,
      },

      encryptionAuthTag: {
        type:
          String,

        required:
          true,

        select:
          false,
      },

      fingerprint: {
        type:
          String,

        required:
          true,

        unique:
          true,

        index:
          true,
      },

      createdBy: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref:
          "User",

        required:
          true,

        index:
          true,
      },

      lastUsedAt: {
        type:
          Date,

        default:
          null,
      },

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

sshKeySchema.index({
  createdBy:
    1,

  createdAt:
    -1,
});

export default mongoose.model(
  "SSHKey",
  sshKeySchema
);