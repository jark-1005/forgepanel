import rateLimit from "express-rate-limit";

const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  max: 100,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message:
      "Too many requests. Please try again later.",
  },
});


export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
});

export const deploymentLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 20,
});
export default rateLimiter;