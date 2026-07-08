import rateLimit from "express-rate-limit";
import { env } from "../config/env";

export const uploadRateLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  limit: env.rateLimit.maxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many upload requests. Please wait a moment and try again.",
  },
});
