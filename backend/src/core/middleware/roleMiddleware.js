import AppError from "../errors/appError.js";
import ERROR_CODES from "../errors/errorCodes.js";

const roleMiddleware = (...allowedRoles) => {
    return (req, res, next) => {
        // Authentication must happen before role authorization.
        if (!req.user) {
            return next(
                new AppError(
                    "Authentication required",
                    401,
                    ERROR_CODES.UNAUTHORIZED
                )
            );
        }

        // Check whether the authenticated user has a role.
        if (!req.user.role) {
            return next(
                new AppError(
                    "User role is missing",
                    403,
                    ERROR_CODES.FORBIDDEN
                )
            );
        }

        // Check whether the user's role is allowed (case-insensitive).
        const userRole = String(req.user.role).toLowerCase();
        const allowed = allowedRoles.map((r) => String(r).toLowerCase());
        if (!allowed.includes(userRole)) {
            return next(
                new AppError(
                    "You do not have permission to access this resource",
                    403,
                    ERROR_CODES.FORBIDDEN
                )
            );
        }

        next();
    };
};

export default roleMiddleware;
