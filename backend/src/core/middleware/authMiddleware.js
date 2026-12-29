import AppError from "../errors/appError.js";
import ERROR_CODES from "../errors/errorCodes.js";
import { verifyAccessToken } from "../utils/jwt.js";

const authMiddleware = (req, res, next) => {
    const authorizationHeader = req.headers.authorization;

    // Check whether the Authorization header exists.
    if (!authorizationHeader) {
        return next(
            new AppError(
                "Authentication required",
                401,
                ERROR_CODES.UNAUTHORIZED
            )
        );
    }

    // Expected format: Authorization: Bearer <token>
    const [scheme, token] = authorizationHeader.split(" ");

    if (scheme !== "Bearer" || !token) {
        return next(
            new AppError(
                "Invalid authorization header",
                401,
                ERROR_CODES.UNAUTHORIZED
            )
        );
    }

    try {
        const decodedToken = verifyAccessToken(token);    // Verify the access token using the existing JWT utility.
        if (decodedToken.mfaStage) {
            return next(
                new AppError(
                    "Complete multi-factor authentication before accessing this resource",
                    401,
                    ERROR_CODES.UNAUTHORIZED
                )
            );
        }
        req.user = decodedToken;                          // Attach authenticated user information to the request.

        next();
    } catch (error) {
        return next(
            new AppError(
                "Invalid or expired access token",
                401,
                ERROR_CODES.UNAUTHORIZED
            )
        );
    }
};

export default authMiddleware;