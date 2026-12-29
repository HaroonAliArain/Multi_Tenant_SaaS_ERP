import logger from "../utils/logger.js";
import { sendError } from "../utils/response.js";

const errorMiddleware = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const code = err.code || "INTERNAL_SERVER_ERROR";
    const message = err.message || "Internal server error";

    logger.error({
        message: err.message,
        code,
        statusCode,
        method: req.method,
        url: req.originalUrl,
        stack: err.stack,
    });

    return sendError(res, {
        statusCode,
        message,
        code,
        errors: err.errors || null,
    });
};

export default errorMiddleware;