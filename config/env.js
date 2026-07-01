import dotenv from "dotenv";

dotenv.config();

const env = {
  NODE_ENV: process.env.NODE_ENV || "development",

  PORT: Number(process.env.PORT) || 5000,

  CLIENT_URL:
    process.env.CLIENT_URL || "http://localhost:5173",

  MONGO_URI:
    process.env.MONGO_URI ||
    "mongodb://127.0.0.1:27017/forgepanel",

  JWT_SECRET:
    process.env.JWT_SECRET || "change_this_secret",

  JWT_EXPIRES:
    process.env.JWT_EXPIRES || "1d",

  REFRESH_SECRET:
    process.env.REFRESH_SECRET ||
    "change_this_refresh_secret",

  REFRESH_EXPIRES:
    process.env.REFRESH_EXPIRES || "30d",

  UPLOAD_PATH:
    process.env.UPLOAD_PATH || "./uploads",

  LOG_PATH:
    process.env.LOG_PATH || "./logs",
};

export default env;