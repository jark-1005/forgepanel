import mongoose from "mongoose";

const monitoringSchema = new mongoose.Schema(
  {
    server: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Server",
      required: true,
      index: true,
    },

    cpu: Number,

    memory: Number,

    disk: Number,

    swap: Number,

    networkIn: Number,

    networkOut: Number,

    uptime: Number,
  },
  {
    timestamps: true,
  }
);

export default mongoose.model(
  "Monitoring",
  monitoringSchema
);