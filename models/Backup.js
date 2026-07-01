import mongoose from "mongoose";

const backupSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },

    filename: {
      type: String,
      required: true,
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

    status: {
      type: String,
      enum: [
        "creating",
        "completed",
        "failed",
      ],
      default: "creating",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Backup", backupSchema);