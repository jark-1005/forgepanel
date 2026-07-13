import mongoose from "mongoose";

const ORGANIZATION_ROLES = [
  "OWNER",
  "ADMIN",
  "MEMBER",
  "VIEWER",
];

const ORGANIZATION_STATUS = [
  "ACTIVE",
  "SUSPENDED",
  "ARCHIVED",
];

const memberSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    role: {
      type: String,
      enum: ORGANIZATION_ROLES,
      default: "MEMBER",
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INVITED", "REMOVED"],
      default: "ACTIVE",
    },

    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false,
  }
);

const organizationSchema = new mongoose.Schema(
  {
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
      unique: true,
      lowercase: true,
      trim: true,
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    members: {
      type: [memberSchema],
      default: [],
    },

    settings: {
      timezone: {
        type: String,
        default: "UTC",
      },

      locale: {
        type: String,
        default: "en",
      },

      theme: {
        type: String,
        default: "system",
      },

      notifications: {
        type: Boolean,
        default: true,
      },
    },

    status: {
      type: String,
      enum: ORGANIZATION_STATUS,
      default: "ACTIVE",
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

organizationSchema.index({ slug: 1 }, { unique: true });

organizationSchema.index({
  "members.user": 1,
});

organizationSchema.index({
  owner: 1,
});

organizationSchema.index({
  status: 1,
});

const Organization = mongoose.model(
  "Organization",
  organizationSchema
);

export default Organization;