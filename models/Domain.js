import mongoose from "mongoose";

const domainSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },

    domain: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    isPrimary: {
      type: Boolean,
      default: false,
    },

    redirectTo: {
      type: String,
      default: "",
    },

    sslEnabled: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Domain", domainSchema);