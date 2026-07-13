import jwt from "jsonwebtoken";

import env from "../config/env.js";

const auth = (
  req,
  res,
  next
) => {
  const authHeader =
    req.headers.authorization;

  if (
    !authHeader ||
    !authHeader.startsWith(
      "Bearer "
    )
  ) {
    return res
      .status(401)
      .json({
        success:
          false,

        message:
          "Unauthorized",
      });
  }

  const token =
    authHeader.substring(7);

  try {
    const decoded =
      jwt.verify(
        token,
        env.JWT_SECRET
      );

req.user = {
  ...decoded,

  id: decoded.id,
  _id: decoded.id,

  organizationId:
    decoded.organizationId ?? null,

  workspaceId:
    decoded.workspaceId ?? null,
};

    next();
  } catch {
    return res
      .status(401)
      .json({
        success:
          false,

        message:
          "Invalid Token",
      });
  }
};

export default auth;