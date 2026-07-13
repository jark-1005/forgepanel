import mongoose from "mongoose";

const backupSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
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
    filename: {
      type: String,
      required: true,
    },
    server: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Server",
  required: true,
  index: true,
},
createdBy: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  required: true,
},
type: {
  type: String,
  enum: [
    "project",
    "database",
    "full-server",
  ],
  default: "project",
},

    path: {
      type: String,
      required: true,
    },

    size: {
      type: Number,
      default: 0,
    },

    checksum: String,
restoredAt: Date,

restoredBy: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
},
errorMessage: {
  type: String,
  default: "",
},
method: {
  type: String,
  enum: [
    "manual",
    "scheduled",
    "before-deployment",
    "release-snapshot",
  ],
  default: "manual",
},
compression: {
  type: String,
  enum: [
    "zip",
    "tar",
    "tar.gz",
  ],
  default: "tar.gz",
},
isDeleted: {
  type: Boolean,
  default: false,
},

deletedAt: Date,
    status: {
      type: String,
      enum: [
  "queued",
  "creating",
  "completed",
  "failed",
  "restoring",
],
      default: "creating",
    },
  },
  {
    timestamps: true,
  }
);

backupSchema.index({
    organization: 1,
    workspace: 1,
    project: 1,
});

backupSchema.index({
    organization: 1,
    workspace: 1,
    server: 1,
});
backupSchema.index({
  project: 1,
  createdAt: -1,
});

backupSchema.index({
  server: 1,
  createdAt: -1,
});
export default mongoose.model("Backup", backupSchema);