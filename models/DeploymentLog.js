import mongoose from "mongoose";

const deploymentLogSchema = new mongoose.Schema(
  {
    deployment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Deployment",
      required: true,
      index: true,
    },

    level: {
      type: String,
      enum: [
        "info",
        "warning",
        "error",
        "success",
      ],
      default: "info",
    },

    message: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model(
  "DeploymentLog",
  deploymentLogSchema
);