import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema(
  {
    /* -------------------------------------------------------
     * PANEL INFORMATION
     * ----------------------------------------------------- */

    panelName: {
      type: String,
      default: "ForgePanel",
    },

    panelUrl: {
      type: String,
      default: "",
    },

    logo: {
      type: String,
      default: "",
    },

    favicon: {
      type: String,
      default: "",
    },

    version: {
      type: String,
      default: "1.0.0",
    },

    timezone: {
      type: String,
      default: "Asia/Kolkata",
    },

    language: {
      type: String,
      default: "en",
    },

    theme: {
      type: String,
      enum: ["light", "dark", "system"],
      default: "dark",
    },

    /* -------------------------------------------------------
     * SMTP
     * ----------------------------------------------------- */

    smtp: {
      enabled: {
        type: Boolean,
        default: false,
      },

      host: String,

      port: Number,

      username: String,

      password: {
        type: String,
        select: false,
      },

      secure: {
        type: Boolean,
        default: true,
      },

      fromEmail: String,

      fromName: String,
    },

    /* -------------------------------------------------------
     * BACKUPS
     * ----------------------------------------------------- */

    backups: {
      enabled: {
        type: Boolean,
        default: true,
      },

      location: {
        type: String,
        default: "/var/backups",
      },

      retentionDays: {
        type: Number,
        default: 30,
      },

      compression: {
        type: Boolean,
        default: true,
      },
    },

    /* -------------------------------------------------------
     * SECURITY
     * ----------------------------------------------------- */

    security: {
      sessionTimeout: {
        type: Number,
        default: 1440,
      },

      maxLoginAttempts: {
        type: Number,
        default: 5,
      },

      passwordMinLength: {
        type: Number,
        default: 8,
      },

      forceHTTPS: {
        type: Boolean,
        default: true,
      },

      allowRegistration: {
        type: Boolean,
        default: false,
      },

      maintenanceMode: {
        type: Boolean,
        default: false,
      },
    },

    /* -------------------------------------------------------
     * NOTIFICATIONS
     * ----------------------------------------------------- */

    notifications: {
      email: {
        type: Boolean,
        default: false,
      },

      desktop: {
        type: Boolean,
        default: true,
      },

      deployment: {
        type: Boolean,
        default: true,
      },

      backup: {
        type: Boolean,
        default: true,
      },

      ssl: {
        type: Boolean,
        default: true,
      },
    },

    /* -------------------------------------------------------
     * DEPLOYMENT DEFAULTS
     * ----------------------------------------------------- */

    deployment: {
      defaultBranch: {
        type: String,
        default: "main",
      },

      autoRestart: {
        type: Boolean,
        default: true,
      },

      cleanupOldDeployments: {
        type: Boolean,
        default: true,
      },

      keepDeployments: {
        type: Number,
        default: 20,
      },
    },

    /* -------------------------------------------------------
     * AUDIT
     * ----------------------------------------------------- */

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

/* -------------------------------------------------------
 * VIRTUALS
 * ----------------------------------------------------- */

settingsSchema.virtual("createdByUser", {
  ref: "User",
  localField: "createdBy",
  foreignField: "_id",
  justOne: true,
});

settingsSchema.virtual("updatedByUser", {
  ref: "User",
  localField: "updatedBy",
  foreignField: "_id",
  justOne: true,
});

settingsSchema.set("toJSON", {
  virtuals: true,
});

export default mongoose.model("Settings", settingsSchema);