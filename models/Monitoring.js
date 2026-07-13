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
cpuCores: Number,

cpuTemperature: Number,
    memory: Number,
memoryUsed: Number,

memoryTotal: Number,
    disk: Number,
diskUsed: Number,
loadAverage: {
    type: [Number],
    default: [],
},
diskTotal: Number,
    swapUsed: Number,

swapTotal: Number,

    networkIn: Number,

    networkOut: Number,
pm2Processes: {
    type: Number,
    default: 0,
},
dockerContainers: {
    type: Number,
    default: 0,
},
status: {
    type: String,
    enum: [
        "healthy",
        "warning",
        "critical"
    ],
    default: "healthy",
},

    uptime: Number,
  },
  {
    timestamps: true,
  }
  
);

monitoringSchema.index({
    server: 1,
    createdAt: -1,
});
export default mongoose.model(
  "Monitoring",
  monitoringSchema
);