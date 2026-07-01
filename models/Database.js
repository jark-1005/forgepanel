import mongoose from "mongoose";

const databaseSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    type: {
      type: String,
      enum: [
        "mongodb",
        "postgresql",
        "mysql",
        "redis",
      ],
      required: true,
    },

    databaseName: {
      type: String,
      required: true,
    },

    username: String,

    password: String,

    host: String,

    port: Number,
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Database", databaseSchema);