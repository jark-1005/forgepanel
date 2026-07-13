import mongoose from "mongoose";

const projectHealthRecordSchema =
  new mongoose.Schema(
    {
      project: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref: "Project",
        required: true,
        index: true,
      },

      server: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref: "Server",
        required: true,
        index: true,
      },

      status: {
        type: String,
        required: true,
        enum: [
          "healthy",
          "degraded",
          "process_down",
          "port_closed",
          "health_check_failed",
        ],
        index: true,
      },

      failureCode: {
        type: String,
        default: null,
      },

      diagnosis: {
        type: String,
        default: null,
      },

      processStatus: {
        type: String,
        default: null,
      },

      processManager: {
        type: String,
        default: null,
      },

      processName: {
        type: String,
        default: null,
      },

      pid: {
        type: Number,
        default: null,
      },

      configuredPort: {
        type: Number,
        default: null,
      },

      portListening: {
        type: Boolean,
        default: null,
      },

      httpStatus: {
        type: Number,
        default: null,
      },

      responseTimeMs: {
        type: Number,
        default: null,
      },

      transition: {
        type: String,
        enum: [
          "normal",
          "degradation_detected",
          "outage_started",
          "failure_streak_continues",
          "recovery_detected",
        ],
        default: "normal",
        index: true,
      },

      checkedAt: {
        type: Date,
        required: true,
        default: Date.now,
        index: true,
      },
    },
    {
      timestamps: true,
      versionKey: false,
    }
  );

projectHealthRecordSchema.index({
  project: 1,
  checkedAt: -1,
});

projectHealthRecordSchema.index({
  project: 1,
  status: 1,
  checkedAt: -1,
});

projectHealthRecordSchema.index({
  project: 1,
  transition: 1,
  checkedAt: -1,
});

projectHealthRecordSchema.index({
  server: 1,
  checkedAt: -1,
});

const ProjectHealthRecord =
  mongoose.model(
    "ProjectHealthRecord",
    projectHealthRecordSchema
  );

export default ProjectHealthRecord;