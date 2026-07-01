import mongoose from "mongoose";

const sshKeySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    publicKey: {
      type: String,
      required: true,
    },

    privateKey: {
      type: String,
      required: true,
      select: false,
    },

    fingerprint: {
      type: String,
      unique: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("SSHKey", sshKeySchema);