import mongoose from "mongoose";

const WORKSPACE_STATUS = [
  "ACTIVE",
  "ARCHIVED",
];

const workspaceSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    description: {
      type: String,
      default: "",
      maxlength: 500,
      trim: true,
    },

    settings: {
      theme: {
        type: String,
        default: "system",
      },

      defaultRuntime: {
        type: String,
        enum: ["node", "python", "php"],
        default: "node",
      },

      region: {
        type: String,
        default: "global",
      },

      environment: {
        type: String,
        enum: [
          "development",
          "staging",
          "production",
        ],
        default: "production",
      },
    },

    status: {
      type: String,
      enum: WORKSPACE_STATUS,
      default: "ACTIVE",
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

/*
-------------------------------------------------------
Indexes
-------------------------------------------------------
*/

// Workspace slug must be unique within an organization
workspaceSchema.index(
  {
    organization: 1,
    slug: 1,
  },
  {
    unique: true,
  }
);

workspaceSchema.index({
  organization: 1,
  createdAt: -1,
});

workspaceSchema.index({
  status: 1,
});

const Workspace = mongoose.model(
  "Workspace",
  workspaceSchema
);

export default Workspace;