import mongoose from "mongoose";

const deploymentSchema = new mongoose.Schema(
  {
    /* -------------------------------------------------------
     * RELATIONSHIPS
     * ----------------------------------------------------- */

    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },

    server: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Server",
      required: true,
      index: true,
    },

    triggeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    /* -------------------------------------------------------
     * SOURCE
     * ----------------------------------------------------- */

    source: {
      type: String,
      enum: [
        "manual",
        "github",
        "gitlab",
        "bitbucket",
        "webhook",
        "api",
      ],
      default: "manual",
    },

    repository: {
      type: String,
      default: "",
    },

    branch: {
      type: String,
      default: "main",
    },

    commitHash: {
      type: String,
      default: "",
    },

    commitMessage: {
      type: String,
      default: "",
    },

    commitAuthor: {
      type: String,
      default: "",
    },

    /* -------------------------------------------------------
     * COMMANDS
     * ----------------------------------------------------- */

    installCommand: {
      type: String,
      default: "",
    },

    buildCommand: {
      type: String,
      default: "",
    },

    startCommand: {
      type: String,
      default: "",
    },

    /* -------------------------------------------------------
     * STATUS
     * ----------------------------------------------------- */

    status: {
      type: String,
      enum: [
        "queued",
        "pending",
        "running",
        "success",
        "failed",
        "cancelled",
      ],
      default: "queued",
      index: true,
    },

    exitCode: {
      type: Number,
      default: null,
    },

    duration: {
      type: Number,
      default: 0,
    },

    startedAt: Date,

    finishedAt: Date,

    /* -------------------------------------------------------
     * DEPLOYMENT
     * ----------------------------------------------------- */

    deploymentMethod: {
      type: String,
      enum: [
        "pm2",
        "docker",
        "docker-compose",
        "systemd",
      ],
      default: "pm2",
    },

    deployedPath: {
      type: String,
      default: "",
    },

    rollbackAvailable: {
      type: Boolean,
      default: false,
    },

    /* -------------------------------------------------------
     * ERROR
     * ----------------------------------------------------- */

    errorMessage: {
      type: String,
      default: "",
    },

    /* -------------------------------------------------------
     * SOFT DELETE
     * ----------------------------------------------------- */

    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },

    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

/* -------------------------------------------------------
 * INDEXES
 * ----------------------------------------------------- */

deploymentSchema.index({ project: 1 });

deploymentSchema.index({ server: 1 });

deploymentSchema.index({ status: 1 });

deploymentSchema.index({ createdAt: -1 });

/* -------------------------------------------------------
 * VIRTUALS
 * ----------------------------------------------------- */

deploymentSchema.virtual("deploymentLogs", {
  ref: "DeploymentLog",
  localField: "_id",
  foreignField: "deployment",
});

deploymentSchema.set("toJSON", {
  virtuals: true,
});

export default mongoose.model("Deployment", deploymentSchema);