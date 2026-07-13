import mongoose from "mongoose";

const deploymentPolicySchema =
  new mongoose.Schema(
    {
      project: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref:
          "Project",

        required:
          true,

        unique:
          true,

        index:
          true,
      },

      enabled: {
        type:
          Boolean,

        default:
          true,
      },

      /*
      -------------------------------------------------------
      CONCURRENCY
      -------------------------------------------------------
      */

      maxConcurrentOperations: {
        type:
          Number,

        min:
          1,

        default:
          1,
      },

      rejectConcurrentOperation: {
        type:
          Boolean,

        default:
          true,
      },

      /*
      -------------------------------------------------------
      QUEUE RECOVERY
      -------------------------------------------------------
      */

      claimTimeoutMs: {
        type:
          Number,

        min:
          1000,

        default:
          300000,
      },

      heartbeatIntervalMs: {
        type:
          Number,

        min:
          1000,

        default:
          15000,
      },

      maxQueueAttempts: {
        type:
          Number,

        min:
          1,

        default:
          3,
      },

      recoverStaleClaims: {
        type:
          Boolean,

        default:
          true,
      },

      /*
      -------------------------------------------------------
      RELEASE RETENTION
      -------------------------------------------------------
      */

      maxRetainedReleases: {
        type:
          Number,

        min:
          1,

        default:
          10,
      },

      retainFailedReleases: {
        type:
          Boolean,

        default:
          true,
      },

      /*
      -------------------------------------------------------
      HEALTH POLICY
      -------------------------------------------------------
      */

      requireHealthCheck: {
        type:
          Boolean,

        default:
          false,
      },

      failOnUnhealthyRelease: {
        type:
          Boolean,

        default:
          true,
      },

      /*
      -------------------------------------------------------
      ROLLBACK POLICY
      -------------------------------------------------------
      */

      automaticRollback: {
        type:
          Boolean,

        default:
          false,
      },

      rollbackOnHealthFailure: {
        type:
          Boolean,

        default:
          true,
      },

      /*
      -------------------------------------------------------
      METRICS
      -------------------------------------------------------
      */

      metricsEnabled: {
        type:
          Boolean,

        default:
          true,
      },

      /*
      -------------------------------------------------------
      AUDIT
      -------------------------------------------------------
      */

      createdBy: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref:
          "User",

        default:
          null,
      },

      updatedBy: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref:
          "User",

        default:
          null,
      },

      isDeleted: {
        type:
          Boolean,

        default:
          false,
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

deploymentPolicySchema.index({
  project:
    1,

  isDeleted:
    1,
});

export default mongoose.model(
  "DeploymentPolicy",
  deploymentPolicySchema
);