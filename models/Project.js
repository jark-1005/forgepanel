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
   
    },
    workspace: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Workspace",
  required: false,
  default: null,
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
    gitCredential: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "GitCredential",
  default: null,
},

deploymentStrategy: {
    type: String,
    enum: [
        "rolling",
        "recreate",
        "blue-green"
    ],
    default: "rolling"
},
lastBuildStatus: {
    type: String,
    enum: [
        "success",
        "failed",
        "pending"
    ],
    default: "pending"
},

organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: false,
    default: null,
    index: true,
},
workspace: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Workspace",
    required: false,
    default: null,
    index: true,
},
lastCommitHash: {
    type: String,
    default: ""
},

lastCommitMessage: {
    type: String,
    default: ""
},
icon: {
    type: String,
    default: ""
},

favorite: {
    type: Boolean,
    default: false,
},
archived: {
    type: Boolean,
    default: false,
},
    autoDeploy: {
      type: Boolean,
      default: false,
    },
webhookSecret: {
  type: String,
  default: "",
  select: false,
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
deploymentPath: {
  type: String,
  required: true,
},

repositoryVisibility: {
  type: String,
  enum: ["public", "private"],
  default: "private",
},
protectedBranch: {
  type: Boolean,
  default: false,
},
publishDirectory: {
  type: String,
  default: "dist",
},
deploymentType: {
  type: String,
  enum: [
    "pm2",
    "docker",
    "static",
    "python",
  ],
  default: "pm2",
},
    notes: {
      type: String,
      default: "",
    },
lastSuccessfulDeployment: Date,
deploymentLocked: {
  type: Boolean,
  default: false,
},
    /* -------------------------------------------------------
     * SOFT DELETE
     * ----------------------------------------------------- */

    isDeleted: {
      type: Boolean,
      default: false,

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



projectSchema.index({ server: 1 });

projectSchema.index({ createdBy: 1 });

projectSchema.index({ status: 1 });

projectSchema.index({
  server: 1,
  status: 1,
  isDeleted: 1,
});
projectSchema.index({
  workspace: 1,
});

projectSchema.index({
  workspace: 1,
  status: 1,
});

projectSchema.index({
  workspace: 1,
  server: 1,
});

projectSchema.index({
  createdAt: -1,
});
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

projectSchema.pre("save", function () {
  if (this.slug) {
    this.slug = this.slug.toLowerCase().trim();
  }
});

projectSchema.set("toJSON", {
  virtuals: true,
});

export default mongoose.model("Project", projectSchema);