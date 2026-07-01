import mongoose from "mongoose";

const sslSchema = new mongoose.Schema(
  {
    domain: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Domain",
      required: true,
      unique: true,
    },

    provider: {
      type: String,
      default: "Let's Encrypt",
    },

    certificatePath: String,

    privateKeyPath: String,

    issuedAt: Date,

    expiresAt: Date,

    autoRenew: {
      type: Boolean,
      default: true,
    },

    status: {
      type: String,
      enum: [
        "active",
        "expired",
        "pending",
      ],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("SSL", sslSchema);