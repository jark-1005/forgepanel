import { errorResponse } from "../utils/response.js";

const errorHandler = (
  err,
  req,
  res,
  next
) => {
  console.error(err);

  const statusCode =
    err.statusCode || 500;

  return errorResponse(
    res,
    err.message ||
      "Internal Server Error",
    statusCode,
    err.errors ?? null
  );
};

export default errorHandler;