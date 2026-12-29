import rateLimit from "express-rate-limit";
import env from "../../config/env.js";

const rateLimitMiddleware = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: env.nodeEnv === "production" ? 3000 : 10000,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: (req) => {
        return (
            req.path === "/health" ||
            req.path === "/ready" ||
            req.path === "/ops/status" ||
            req.path.startsWith("/api/notifications")
        );
    },
    message: {
        success: false,
        message: "Too many requests. Please try again later.",
        code: "RATE_LIMIT_EXCEEDED",
    },
});

export default rateLimitMiddleware;