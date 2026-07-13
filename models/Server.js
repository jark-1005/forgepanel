import mongoose from "mongoose";

const serverSchema = new mongoose.Schema(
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

    description: {
      type: String,
      default: "",
    },

   hostname: {
  type: String,
  required: true,
  trim: true,
  lowercase: true,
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
    ipAddress: {
      type: String,
      required: true,
      unique: true,

      trim:true,
    },

    sshPort: {
      type: Number,
      default: 22,
      min: 1,
      max: 65535,
    },

    /* -------------------------------------------------------
     * OPERATING SYSTEM
     * ----------------------------------------------------- */

    operatingSystem: {
      type: String,
      default: "Ubuntu",
    },

    osVersion: {
      type: String,
      default: "",
    },

    architecture: {
      type: String,
      enum: ["x64", "arm64", "arm", "unknown"],
      default: "x64",
    },

    kernelVersion: {
      type: String,
      default: "",
    },

    timezone: {
      type: String,
      default: "Asia/Kolkata",
    },

    /* -------------------------------------------------------
     * SSH CONNECTION
     * ----------------------------------------------------- */

    username: {
      type: String,
      required: true,
    },

    authType: {
      type: String,
      enum: ["password", "privateKey"],
      default: "privateKey",
    },

    sshKey: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SSHKey",
      default: null,
      select: false
    },
encryptedPassword: {
  type: String,
  default: null,
  select: false,
},

encryptedPassphrase: {
  type: String,
  default: null,
  select: false,
},


    /* -------------------------------------------------------
     * SERVER STATUS
     * ----------------------------------------------------- */

    status: {
      type: String,
      enum: [
  "never-connected",
  "connecting",
  "online",
  "offline",
  "maintenance",
  "error",
],
      default: "never-connected",
  
    },
    lastConnectedAt: Date,

lastHealthCheckAt: Date,

lastDeploymentAt: Date,
latency: {
    type: Number,
    default: null
},
provider: {
    type: String,
    enum: [
        "Hostinger",
        "AWS",
        "Azure",
        "GCP",
        "DigitalOcean",
        "Hetzner",
        "Vultr",
        "Local",
        "Custom"
    ],
    default: "Custom"
},
region: {
    type: String,
    default: ""
},
workspace: {
    type: String,
    default: "/var/www"
},
connectionCount: {
    type: Number,
    default: 0
},

failedConnections: {
    type: Number,
    default: 0
},

    isLocal: {
      type: Boolean,
      default: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    
    },

    /* -------------------------------------------------------
     * HARDWARE
     * ----------------------------------------------------- */

    cpuCores: {
      type: Number,
      default: 0,
    },

    totalMemory: {
      type: Number,
      default: 0,
    },

    totalDisk: {
      type: Number,
      default: 0,
    },

    /* -------------------------------------------------------
     * PANEL FEATURES
     * ----------------------------------------------------- */

    dockerInstalled: {
      type: Boolean,
      default: false,
    },

    pm2Installed: {
      type: Boolean,
      default: false,
    },

    nginxInstalled: {
      type: Boolean,
      default: false,
    },

    nodeVersion: {
      type: String,
      default: "",
    },

    npmVersion: {
      type: String,
      default: "",
    },

    /* -------------------------------------------------------
     * TAGS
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
     * OWNERSHIP
     * ----------------------------------------------------- */

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
     
    },
    workspace: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Workspace",
    required: false, // Will become required after migration
    default: null,
    index: true,
},

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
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

serverSchema.index({ name: 1 });

serverSchema.index({ ipAddress: 1 });

serverSchema.index({ status: 1 });
serverSchema.index({
    workspace: 1,
});

serverSchema.index({
  isDeleted: 1,
  isActive: 1,
  status: 1,
  createdAt: -1,
});
serverSchema.index({ createdBy: 1 });
/* -------------------------------------------------------
 * VIRTUALS
 * ----------------------------------------------------- */

serverSchema.virtual("projects", {
  ref: "Project",
  localField: "_id",
  foreignField: "server",
});

serverSchema.virtual("monitoring", {
  ref: "Monitoring",
  localField: "_id",
  foreignField: "server",
});

serverSchema.virtual("activities", {
  ref: "Activity",
  localField: "_id",
  foreignField: "entityId",
});

/* -------------------------------------------------------
 * MIDDLEWARE
 * ----------------------------------------------------- */

/* -------------------------------------------------------
 * MIDDLEWARE
 * ----------------------------------------------------- */

serverSchema.pre("save", function () {
  if (this.hostname) {
    this.hostname = this.hostname.trim();
  }

  if (this.name) {
    this.name = this.name.trim();
  }
});
/* -------------------------------------------------------
 * JSON
 * ----------------------------------------------------- */

serverSchema.set("toJSON", {
  virtuals: true,
});

export default mongoose.model("Server", serverSchema);