import AppError from "../errors/appError.js";
import ERROR_CODES from "../errors/errorCodes.js";
import { verifyAccessToken } from "../utils/jwt.js";

const mfaTokenMiddleware = (requiredStage, requiredAccountType) => (req, res, next) => {
    const authorizationHeader = req.headers.authorization;
    const [scheme, token] = String(authorizationHeader || "").split(" ");

    if (scheme !== "Bearer" || !token) {
        return next(new AppError("MFA challenge token required", 401, ERROR_CODES.UNAUTHORIZED));
    }

    try {
        const claims = verifyAccessToken(token);
        if (
            claims.mfaStage !== requiredStage
            || claims.accountType !== requiredAccountType
            || !claims.userId
            || (requiredAccountType === "user" && !claims.tenantId)
        ) {
            return next(new AppError("Invalid MFA challenge token", 401, ERROR_CODES.UNAUTHORIZED));
        }

        req.mfa = claims;
        return next();
    } catch {
        return next(new AppError("Invalid or expired MFA challenge token", 401, ERROR_CODES.UNAUTHORIZED));
    }
};

export default mfaTokenMiddleware;
