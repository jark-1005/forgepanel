import mongoose from "mongoose";

const volumeSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    hostPath: {
      type: String,
      required: true,
    },

    containerPath: {
      type: String,
      required: true,
    },

    readOnly: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Volume", volumeSchema);