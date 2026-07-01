import mongoose from "mongoose";

const environmentSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },

    key: {
      type: String,
      required: true,
      trim: true,
    },

    value: {
      type: String,
      required: true,
    },

    encrypted: {
      type: Boolean,
      default: false,
    },

    category: {
      type: String,
      default: "general",
    },
  },
  {
    timestamps: true,
  }
);

environmentSchema.index(
  { project: 1, key: 1 },
  { unique: true }
);

export default mongoose.model("Environment", environmentSchema);