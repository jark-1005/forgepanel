import http from "http";

import app from "./app.js";

import env from "./config/env.js";

import connectDatabase from "./config/database.js";

import { logger } from "./utils/logger.js";

const startServer = async () => {
  try {
    await connectDatabase();

    const server = http.createServer(app);

    server.listen(env.PORT, () => {
      logger.success(
        `🚀 ForgePanel running on http://localhost:${env.PORT}`
      );
    });
  } catch (error) {
    logger.error(error.message);
    process.exit(1);
  }
};

startServer();