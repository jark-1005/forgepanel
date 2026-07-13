import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    action: {
      type: String,
      required: true,
      index: true,
    },

    method: String,

    endpoint: String,

    ip: String,

    userAgent: String,

    body: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

auditLogSchema.index({
  createdAt: -1,
});

export default mongoose.model(
  "AuditLog",
  auditLogSchema
);