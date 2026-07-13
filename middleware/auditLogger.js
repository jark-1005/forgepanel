import AuditLog from "../models/AuditLog.js";

export default function auditLogger(action) {
  return async (req, res, next) => {
    try {
      await AuditLog.create({
        user: req.user?._id || null,

        action,

        method: req.method,

        endpoint: req.originalUrl,

        ip: req.ip,

        userAgent: req.headers["user-agent"],

        body: req.body,
      });
    } catch (error) {
      console.error("Audit Logger:", error.message);
    }

    next();
  };
}