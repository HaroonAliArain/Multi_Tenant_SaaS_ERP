import AppError from "../errors/appError.js";
import ERROR_CODES from "../errors/errorCodes.js";

const adminAuthMiddleware = (req, res, next) => {
    if (!req.user) {
        return next(
            new AppError(
                "Authentication required",
                401,
                ERROR_CODES.UNAUTHORIZED
            )
        );
    }

    if (req.user.role !== "super_admin" || req.user.accountType !== "admin") {
        return next(
            new AppError(
                "Admin access required",
                403,
                ERROR_CODES.FORBIDDEN
            )
        );
    }

    next();
};

export default adminAuthMiddleware;