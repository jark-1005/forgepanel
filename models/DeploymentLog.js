import mongoose from "mongoose";

const deploymentLogSchema =
  new mongoose.Schema(
    {
      /*
      -------------------------------------------------------
      RELATIONSHIPS
      -------------------------------------------------------
      */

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
      LOG TYPE
      -------------------------------------------------------
      */

      level: {
        type:
          String,

        enum: [
          "info",
          "warning",
          "error",
          "success",
          "command",
          "stdout",
          "stderr",
        ],

        default:
          "info",
      },

      step: {
        type:
          String,

        default:
          "",
      },

      /*
      -------------------------------------------------------
      CONTENT
      -------------------------------------------------------
      */

      message: {
        type:
          String,

        required:
          true,
      },
      /*
      -------------------------------------------------------
      SANITIZED DIAGNOSTIC METADATA
      -------------------------------------------------------
      */

      metadata: {
        type:
          mongoose.Schema.Types.Mixed,

        default:
          null,
      },
      command: {
        type:
          String,

        default:
          "",
      },

      stdout: {
        type:
          String,

        default:
          "",
      },

      stderr: {
        type:
          String,

        default:
          "",
      },

      /*
      -------------------------------------------------------
      COMMAND RESULT
      -------------------------------------------------------
      */

      success: {
        type:
          Boolean,

        default:
          null,
      },

      exitCode: {
        type:
          Number,

        default:
          null,
      },

      duration: {
        type:
          Number,

        default:
          0,
      },

      /*
      -------------------------------------------------------
      LOG ORDER
      -------------------------------------------------------
      */

      sequence: {
        type:
          Number,

        required:
          true,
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
INDEXES
-------------------------------------------------------
*/

deploymentLogSchema.index({
  deployment:
    1,

  sequence:
    1,
});

deploymentLogSchema.index({
  deployment:
    1,

  createdAt:
    1,
});

deploymentLogSchema.index({
  project:
    1,

  createdAt:
    -1,
});

deploymentLogSchema.index({
  server:
    1,

  createdAt:
    -1,
});

export default mongoose.model(
  "DeploymentLog",
  deploymentLogSchema
);
