import mongoose from "mongoose";

const cronJobSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    name: {
      type: String,
      required: true,
    },

    command: {
      type: String,
      required: true,
    },

    schedule: {
      type: String,
      required: true,
    },

    enabled: {
      type: Boolean,
      default: true,
    },

    lastRun: Date,

    nextRun: Date,
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("CronJob", cronJobSchema);