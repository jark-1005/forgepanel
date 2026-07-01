import mongoose from "mongoose";
import env from "./env.js";
import { logger } from "../utils/logger.js";

const connectDatabase = async () => {
  try {
    mongoose.set("strictQuery", true);

    const connection = await mongoose.connect(env.MONGO_URI);

    logger.success(
      `MongoDB Connected : ${connection.connection.host}/${connection.connection.name}`
    );
  } catch (error) {
    logger.error(error.message);
    process.exit(1);
  }
};

export default connectDatabase;