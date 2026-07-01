import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import "express-async-errors";
import routes from "./routes/index.js";

import notFound from "./middleware/notFound.js";

import errorHandler from "./middleware/errorHandler.js";

import env from "./config/env.js";

const app = express();

/* -------------------------------------------------------
 * Security
 * ----------------------------------------------------- */

app.use(helmet());

/* -------------------------------------------------------
 * CORS
 * ----------------------------------------------------- */

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);

/* -------------------------------------------------------
 * Parsers
 * ----------------------------------------------------- */

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

/* -------------------------------------------------------
 * Compression
 * ----------------------------------------------------- */

app.use(compression());

/* -------------------------------------------------------
 * Logger
 * ----------------------------------------------------- */

app.use(morgan("dev"));
app.use("/api", routes);

app.use(notFound);

/* Error Handler */

app.use(errorHandler);
/* -------------------------------------------------------
 * Health Check
 * ----------------------------------------------------- */

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "ForgePanel API",
    version: "1.0.0",
  });
});

/* -------------------------------------------------------
 * API Health
 * ----------------------------------------------------- */

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "OK",
    uptime: process.uptime(),
    timestamp: new Date(),
  });
});

/* -------------------------------------------------------
 * 404
 * ----------------------------------------------------- */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route Not Found",
  });
});

export default app;