import mongoose from "mongoose";

const deploymentLogCounterSchema =
  new mongoose.Schema(
    {
      deployment: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref:
          "Deployment",

        required:
          true,

        unique:
          true,

        index:
          true,
      },

      sequence: {
        type:
          Number,

        default:
          0,
      },
    },
    {
      timestamps:
        true,

      versionKey:
        false,
    }
  );

export default mongoose.model(
  "DeploymentLogCounter",
  deploymentLogCounterSchema
);