import mongoose from "mongoose";

const deploymentMetricSchema =
  new mongoose.Schema(
    {
      deployment: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref:
          "Deployment",

        required:
          true,

        index:
          true,
      },

      project: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref:
          "Project",

        required:
          true,

        index:
          true,
      },

      server: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref:
          "Server",

        required:
          true,

        index:
          true,
      },

      /*
      -------------------------------------------------------
      OPERATION
      -------------------------------------------------------
      */

      operation: {
        type:
          String,

        enum: [
          "deployment",
          "rollback",
          "recovery",
          "reconciliation",
        ],

        default:
          "deployment",

        index:
          true,
      },

      /*
      -------------------------------------------------------
      METRIC
      -------------------------------------------------------
      */

      metric: {
        type:
          String,

        required:
          true,

        trim:
          true,

        index:
          true,
      },

      value: {
        type:
          Number,

        required:
          true,

        default:
          0,
      },

      unit: {
        type:
          String,

        default:
          "",
      },

      /*
      -------------------------------------------------------
      DIMENSIONS
      -------------------------------------------------------
      */

      dimensions: {
        type:
          mongoose.Schema.Types.Mixed,

        default: () => ({}),
      },

      /*
      -------------------------------------------------------
      OBSERVATION
      -------------------------------------------------------
      */

      observedAt: {
        type:
          Date,

        default:
          Date.now,

        index:
          true,
      },

      source: {
        type:
          String,

        enum: [
          "worker",
          "queue",
          "release",
          "health",
          "recovery",
          "reconciliation",
        ],

        default:
          "worker",
      },
    },
    {
      timestamps:
        true,

      versionKey:
        false,
    }
  );

deploymentMetricSchema.index({
  deployment:
    1,

  metric:
    1,

  observedAt:
    -1,
});

deploymentMetricSchema.index({
  project:
    1,

  operation:
    1,

  observedAt:
    -1,
});

deploymentMetricSchema.index({
  server:
    1,

  observedAt:
    -1,
});

export default mongoose.model(
  "DeploymentMetric",
  deploymentMetricSchema
);