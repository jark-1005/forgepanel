import mongoose from "mongoose";

import {
  DEPLOYMENT_OPERATION_VALUES,
  DEPLOYMENT_RELEASE_TYPE_VALUES,
  DEPLOYMENT_RELEASE_STATE_VALUES,
  DEPLOYMENT_CLAIM_STATE_VALUES,
} from "../modules/deployments/constants/deployment-operations.constants.js";

const deploymentSchema =
  new mongoose.Schema(
    {
      /* -------------------------------------------------------
       * IDENTITY
       * ----------------------------------------------------- */

      deploymentNumber: {
        type:
          Number,

        required:
          true,
      },

      operation: {
        type:
          String,

        enum:
          DEPLOYMENT_OPERATION_VALUES,

        default:
          "deployment",
      },

      trigger: {
        type:
          String,

        enum: [
          "manual",
          "auto",
          "webhook",
          "scheduler",
        ],

        default:
          "manual",
      },

      /* -------------------------------------------------------
       * RELEASE IDENTITY
       * ----------------------------------------------------- */

      releaseId: {
        type:
          String,

        default:
          "",
      },

      releaseSequence: {
        type:
          Number,

        default:
          0,
      },

      releaseType: {
        type:
          String,

        enum:
          DEPLOYMENT_RELEASE_TYPE_VALUES,

        default:
          "deployment",
      },

      releaseState: {
        type:
          String,

        enum:
          DEPLOYMENT_RELEASE_STATE_VALUES,

        default:
          "pending",
      },

      parentRelease: {
        type:
          mongoose.Schema.Types
            .ObjectId,

        ref:
          "Deployment",

        default:
          null,
      },

      sourceDeployment: {
        type:
          mongoose.Schema.Types
            .ObjectId,

        ref:
          "Deployment",

        default:
          null,
      },

      releaseCreatedAt: {
        type:
          Date,

        default:
          null,
      },

      releaseActivatedAt: {
        type:
          Date,

        default:
          null,
      },

      releaseRetiredAt: {
        type:
          Date,

        default:
          null,
      },

      releaseMetadata: {
        type:
          mongoose.Schema.Types
            .Mixed,

        default: () => ({}),
      },

      /* -------------------------------------------------------
       * EXECUTION OWNERSHIP
       * ----------------------------------------------------- */

      idempotencyKey: {
        type:
          String,

        default:
          "",
      },

      queueJobId: {
        type:
          String,

        default:
          "",
      },

      queueAttempt: {
        type:
          Number,

        default:
          0,
      },

      queuedAt: {
        type:
          Date,

        default:
          null,
      },

      claimState: {
        type:
          String,

        enum:
          DEPLOYMENT_CLAIM_STATE_VALUES,

        default:
          "unclaimed",
      },

      claimToken: {
        type:
          String,

        default:
          "",
      },

      claimedAt: {
        type:
          Date,

        default:
          null,
      },

      heartbeatAt: {
        type:
          Date,

        default:
          null,
      },

      claimReleasedAt: {
        type:
          Date,

        default:
          null,
      },

      /* -------------------------------------------------------
       * POLICY
       * ----------------------------------------------------- */

      policyDecision: {
        type:
          String,

        enum: [
          "pending",
          "allowed",
          "rejected",
        ],

        default:
          "pending",
      },

      policyReason: {
        type:
          String,

        default:
          "",
      },

      policySnapshot: {
        type:
          mongoose.Schema.Types
            .Mixed,

        default: () => ({}),
      },

      /* -------------------------------------------------------
       * ENVIRONMENT
       * ----------------------------------------------------- */

      environmentSnapshot: [
        {
          key:
            String,

          value:
            String,
        },
      ],

      /* -------------------------------------------------------
       * ROLLBACK RELATIONSHIPS
       * ----------------------------------------------------- */

      rollbackDeployment: {
        type:
          mongoose.Schema.Types
            .ObjectId,

        ref:
          "Deployment",

        default:
          null,
      },

      rollbackBackup: {
        type:
          mongoose.Schema.Types
            .ObjectId,

        ref:
          "Backup",

        default:
          null,
      },

      previousDeployment: {
        type:
          mongoose.Schema.Types
            .ObjectId,

        ref:
          "Deployment",

        default:
          null,
      },
organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true,
},

workspace: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Workspace",
    required: true,
    index: true,
},
      preDeploymentBackup: {
        type:
          mongoose.Schema.Types
            .ObjectId,

        ref:
          "Backup",

        default:
          null,
      },

      releaseBackup: {
        type:
          mongoose.Schema.Types
            .ObjectId,

        ref:
          "Backup",

        default:
          null,
      },

      /* -------------------------------------------------------
       * RECOVERY
       * ----------------------------------------------------- */

      recoveryAttempted: {
        type:
          Boolean,

        default:
          false,
      },

      recoverySuccessful: {
        type:
          Boolean,

        default:
          false,
      },

      recoveryErrorMessage: {
        type:
          String,

        default:
          "",
      },

      recoveryStartedAt: {
        type:
          Date,

        default:
          null,
      },

      recoveryFinishedAt: {
        type:
          Date,

        default:
          null,
      },

      recoveryDuration: {
        type:
          Number,

        default:
          0,
      },

      /* -------------------------------------------------------
       * CURRENT RELEASE
       * ----------------------------------------------------- */

      isCurrent: {
        type:
          Boolean,

        default:
          false,
      },

      locked: {
        type:
          Boolean,

        default:
          false,
      },

      /* -------------------------------------------------------
       * DIRECTORY SNAPSHOT
       * ----------------------------------------------------- */

      buildDirectory: {
        type:
          String,

        default:
          "",
      },

      publishDirectory: {
        type:
          String,

        default:
          "",
      },

      /* -------------------------------------------------------
       * RESOURCE METRICS
       * ----------------------------------------------------- */

      cpuUsage: {
        type:
          Number,

        default:
          0,
      },

      memoryUsage: {
        type:
          Number,

        default:
          0,
      },

      queueWaitDuration: {
        type:
          Number,

        default:
          0,
      },

      executionDuration: {
        type:
          Number,

        default:
          0,
      },

      backupDuration: {
        type:
          Number,

        default:
          0,
      },

      /* -------------------------------------------------------
       * RELATIONSHIPS
       * ----------------------------------------------------- */

      project: {
        type:
          mongoose.Schema.Types
            .ObjectId,

        ref:
          "Project",

        required:
          true,
      },

      server: {
        type:
          mongoose.Schema.Types
            .ObjectId,

        ref:
          "Server",

        required:
          true,
      },

      triggeredBy: {
        type:
          mongoose.Schema.Types
            .ObjectId,

        ref:
          "User",

        required:
          true,
      },

      /* -------------------------------------------------------
       * SOURCE
       * ----------------------------------------------------- */

      source: {
        type:
          String,

        enum: [
          "manual",
          "github",
          "gitlab",
          "bitbucket",
          "webhook",
          "api",
        ],

        default:
          "manual",
      },

      repository: {
        type:
          String,

        default:
          "",
      },

      branch: {
        type:
          String,

        default:
          "main",
      },

      commitHash: {
        type:
          String,

        default:
          "",
      },

      commitMessage: {
        type:
          String,

        default:
          "",
      },

      commitAuthor: {
        type:
          String,

        default:
          "",
      },

      /* -------------------------------------------------------
       * COMMANDS
       * ----------------------------------------------------- */

      installCommand: {
        type:
          String,

        default:
          "",
      },

      buildCommand: {
        type:
          String,

        default:
          "",
      },

      startCommand: {
        type:
          String,

        default:
          "",
      },

      /* -------------------------------------------------------
       * STATUS
       * ----------------------------------------------------- */

      status: {
        type:
          String,

        enum: [
          "queued",
          "pending",
          "running",
          "success",
          "failed",
          "cancelled",
        ],

        default:
          "queued",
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

      startedAt: {
        type:
          Date,

        default:
          null,
      },

      finishedAt: {
        type:
          Date,

        default:
          null,
      },

      /* -------------------------------------------------------
       * DEPLOYMENT
       * ----------------------------------------------------- */

      deploymentMethod: {
        type:
          String,

        enum: [
          "pm2",
          "static",
          "docker",
          "docker-compose",
          "systemd",
        ],

        default:
          "pm2",
      },

      processName: {
        type:
          String,

        default:
          "",
      },

      healthCheckUrl: {
        type:
          String,

        default:
          "",
      },

      healthCheckInterval: {
        type:
          Number,

        default:
          5,
      },

      healthCheckRetries: {
        type:
          Number,

        default:
          3,
      },

      healthStatus: {
        type:
          String,

        enum: [
          "pending",
          "checking",
          "healthy",
          "unhealthy",
          "skipped",
        ],

        default:
          "pending",
      },

      deployedPath: {
        type:
          String,

        default:
          "",
      },

      rollbackAvailable: {
        type:
          Boolean,

        default:
          false,
      },

      /* -------------------------------------------------------
       * ERROR
       * ----------------------------------------------------- */

      errorMessage: {
        type:
          String,

        default:
          "",
      },

      /* -------------------------------------------------------
       * SOFT DELETE
       * ----------------------------------------------------- */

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

/* -------------------------------------------------------
 * INDEXES
 * ----------------------------------------------------- */

deploymentSchema.index(
  {
    deploymentNumber:
      1,
  },
  {
    unique:
      true,
  }
);

deploymentSchema.index(
  {
    releaseId:
      1,
  },
  {
    unique:
      true,

    partialFilterExpression: {
      releaseId: {
        $type:
          "string",

        $gt:
          "",
      },
    },

    name:
      "unique_deployment_release_id",
  }
);

deploymentSchema.index({
  project:
    1,
});

deploymentSchema.index(
  {
    project:
      1,
  },
  {
    unique:
      true,

    partialFilterExpression: {
      isCurrent:
        true,

      isDeleted:
        false,
    },

    name:
      "unique_current_deployment_per_project",
  }
);

deploymentSchema.index({
  server:
    1,
});

deploymentSchema.index({
  triggeredBy:
    1,
});

deploymentSchema.index({
  status:
    1,
});

deploymentSchema.index({
  operation:
    1,

  status:
    1,
});
deploymentSchema.index({
    organization: 1,
    workspace: 1,
    project: 1,
});

deploymentSchema.index({
    organization: 1,
    workspace: 1,
    server: 1,
});

deploymentSchema.index({
    organization: 1,
    workspace: 1,
    status: 1,
});
deploymentSchema.index({
  project:
    1,

  status:
    1,

  createdAt:
    -1,
});

deploymentSchema.index({
  project:
    1,

  releaseSequence:
    -1,
});

deploymentSchema.index({
  project:
    1,

  releaseState:
    1,
});

deploymentSchema.index({
  server:
    1,

  status:
    1,
});

deploymentSchema.index({
  claimState:
    1,

  heartbeatAt:
    1,
});

deploymentSchema.index({
  queueJobId:
    1,
});

deploymentSchema.index(
  {
    idempotencyKey:
      1,
  },
  {
    partialFilterExpression: {
      idempotencyKey: {
        $type:
          "string",

        $gt:
          "",
      },
    },

    name:
      "deployment_idempotency_key",
  }
);

deploymentSchema.index({
  createdAt:
    -1,
});

/* -------------------------------------------------------
 * VIRTUALS
 * ----------------------------------------------------- */

deploymentSchema.virtual(
  "deploymentLogs",
  {
    ref:
      "DeploymentLog",

    localField:
      "_id",

    foreignField:
      "deployment",
  }
);

deploymentSchema.set(
  "toJSON",
  {
    virtuals:
      true,
  }
);

export default mongoose.model(
  "Deployment",
  deploymentSchema
);