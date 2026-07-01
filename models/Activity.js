import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
  {
    /* -------------------------------------------------------
     * USER
     * ----------------------------------------------------- */

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    /* -------------------------------------------------------
     * ACTION
     * ----------------------------------------------------- */

    action: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },

    category: {
      type: String,
      enum: [
        "auth",
        "server",
        "project",
        "deployment",
        "domain",
        "ssl",
        "database",
        "backup",
        "cron",
        "terminal",
        "system",
        "settings",
      ],
      required: true,
      index: true,
    },

    /* -------------------------------------------------------
     * ENTITY
     * ----------------------------------------------------- */

    entity: {
      type: String,
      enum: [
        "User",
        "Server",
        "Project",
        "Deployment",
        "Domain",
        "SSL",
        "Database",
        "Backup",
        "CronJob",
        "Settings",
      ],
    },

    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      index: true,
    },

    /* -------------------------------------------------------
     * REQUEST
     * ----------------------------------------------------- */

    method: {
      type: String,
      enum: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    },

    endpoint: {
      type: String,
      default: "",
    },

    statusCode: {
      type: Number,
      default: 200,
    },

    /* -------------------------------------------------------
     * CLIENT INFO
     * ----------------------------------------------------- */

    ipAddress: {
      type: String,
      default: "",
    },

    userAgent: {
      type: String,
      default: "",
    },

    device: {
      type: String,
      default: "",
    },

    browser: {
      type: String,
      default: "",
    },

    operatingSystem: {
      type: String,
      default: "",
    },

    /* -------------------------------------------------------
     * RESULT
     * ----------------------------------------------------- */

    success: {
      type: Boolean,
      default: true,
    },

    message: {
      type: String,
      default: "",
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    duration: {
      type: Number,
      default: 0,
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

activitySchema.index({ user: 1 });

activitySchema.index({ category: 1 });

activitySchema.index({ entity: 1 });

activitySchema.index({ entityId: 1 });

activitySchema.index({ createdAt: -1 });

/* -------------------------------------------------------
 * VIRTUALS
 * ----------------------------------------------------- */

activitySchema.virtual("userInfo", {
  ref: "User",
  localField: "user",
  foreignField: "_id",
  justOne: true,
});

activitySchema.set("toJSON", {
  virtuals: true,
});

export default mongoose.model("Activity", activitySchema);