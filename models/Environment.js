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
    select: false,
},

  isEncrypted: {
    type: Boolean,
    default: true,
},
description: {
    type: String,
    default: "",
},
isSecret: {
    type: Boolean,
    default: true,
},
createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
},
updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
},
deploymentRequired: {
    type: Boolean,
    default: true,
},
isDeleted: {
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