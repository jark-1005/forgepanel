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

/*
-------------------------------------------------------
SECURITY
-------------------------------------------------------
*/

app.use(helmet());

/*
-------------------------------------------------------
CORS
-------------------------------------------------------
*/

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);

/*
-------------------------------------------------------
PARSERS
-------------------------------------------------------
*/

app.use(
  express.json({
    limit: "10mb",
   verify: (
      req,
      res,
      buffer
    ) => {
      req.rawBody =
        buffer;
    },
  })
);

app.use(
  express.urlencoded({
    extended: true,
  })
);

app.use(cookieParser());

/*
-------------------------------------------------------
COMPRESSION
-------------------------------------------------------
*/

app.use(compression());

/*
-------------------------------------------------------
LOGGER
-------------------------------------------------------
*/

app.use(morgan("dev"));

/*
-------------------------------------------------------
ROOT HEALTH
-------------------------------------------------------
*/

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "ForgePanel API",
    version: "1.0.0",
  });
});

/*
-------------------------------------------------------
API HEALTH
-------------------------------------------------------
*/

app.get(
  "/api/health",
  (req, res) => {
    res.json({
      success: true,
      status: "OK",
      uptime: process.uptime(),
      timestamp: new Date(),
    });
  }
);

/*
-------------------------------------------------------
API ROUTES
-------------------------------------------------------
*/

app.use(
  "/api",
  routes
);

/*
-------------------------------------------------------
404
-------------------------------------------------------
*/

app.use(notFound);

/*
-------------------------------------------------------
ERROR HANDLER
-------------------------------------------------------
*/

app.use(errorHandler);

export default app;