import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    /* -------------------------------------------------------
     * BASIC INFORMATION
     * ----------------------------------------------------- */

    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      maxlength: 100,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    description: {
      type: String,
      default: "",
    },

    /* -------------------------------------------------------
     * OWNER & SERVER
     * ----------------------------------------------------- */

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    server: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Server",
      required: true,
      index: true,
    },

    /* -------------------------------------------------------
     * SOURCE CODE
     * ----------------------------------------------------- */

    repository: {
      type: String,
      default: "",
    },

    branch: {
      type: String,
      default: "main",
    },

    gitProvider: {
      type: String,
      enum: [
        "github",
        "gitlab",
        "bitbucket",
        "local",
        "other",
      ],
      default: "github",
    },

    autoDeploy: {
      type: Boolean,
      default: false,
    },

    /* -------------------------------------------------------
     * FRAMEWORK
     * ----------------------------------------------------- */

    framework: {
      type: String,
      enum: [
        "react",
        "vite",
        "next",
        "node",
        "express",
        "nestjs",
        "python",
        "django",
        "flask",
        "docker",
        "static",
        "other",
      ],
      default: "node",
    },

    runtime: {
      type: String,
      default: "node",
    },

    nodeVersion: {
      type: String,
      default: "",
    },

    /* -------------------------------------------------------
     * COMMANDS
     * ----------------------------------------------------- */

    installCommand: {
      type: String,
      default: "npm install",
    },

    buildCommand: {
      type: String,
      default: "",
    },

    startCommand: {
      type: String,
      default: "npm start",
    },

    workingDirectory: {
      type: String,
      required: true,
    },

    /* -------------------------------------------------------
     * NETWORK
     * ----------------------------------------------------- */

    port: {
      type: Number,
      required: true,
      min: 1,
      max: 65535,
    },

    pm2Name: {
      type: String,
      required: true,
      unique: true,
    },

    /* -------------------------------------------------------
     * HEALTH
     * ----------------------------------------------------- */

    healthCheckUrl: {
      type: String,
      default: "",
    },

    healthCheckInterval: {
      type: Number,
      default: 60,
    },

    autoRestart: {
      type: Boolean,
      default: true,
    },

    /* -------------------------------------------------------
     * STATUS
     * ----------------------------------------------------- */

    status: {
      type: String,
      enum: [
        "running",
        "stopped",
        "building",
        "deploying",
        "offline",
        "errored",
      ],
      default: "offline",
      index: true,
    },

    lastDeployment: {
      type: Date,
    },

    /* -------------------------------------------------------
     * NOTES
     * ----------------------------------------------------- */

    tags: [
      {
        type: String,
        trim: true,
      },
    ],

    notes: {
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

projectSchema.index({ slug: 1 });

projectSchema.index({ server: 1 });

projectSchema.index({ createdBy: 1 });

projectSchema.index({ status: 1 });

projectSchema.index({ createdAt: -1 });

/* -------------------------------------------------------
 * VIRTUALS
 * ----------------------------------------------------- */

projectSchema.virtual("deployments", {
  ref: "Deployment",
  localField: "_id",
  foreignField: "project",
});

projectSchema.virtual("domains", {
  ref: "Domain",
  localField: "_id",
  foreignField: "project",
});

projectSchema.virtual("environment", {
  ref: "Environment",
  localField: "_id",
  foreignField: "project",
});

projectSchema.virtual("backups", {
  ref: "Backup",
  localField: "_id",
  foreignField: "project",
});

projectSchema.virtual("cronJobs", {
  ref: "CronJob",
  localField: "_id",
  foreignField: "project",
});

projectSchema.virtual("databases", {
  ref: "Database",
  localField: "_id",
  foreignField: "project",
});

projectSchema.virtual("volumes", {
  ref: "Volume",
  localField: "_id",
  foreignField: "project",
});

/* -------------------------------------------------------
 * MIDDLEWARE
 * ----------------------------------------------------- */

projectSchema.pre("save", function (next) {
  if (this.slug) {
    this.slug = this.slug.toLowerCase().trim();
  }

  next();
});

projectSchema.set("toJSON", {
  virtuals: true,
});

export default mongoose.model("Project", projectSchema);