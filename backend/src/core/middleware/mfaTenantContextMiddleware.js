import resolveTenant from "../../modules/tenant/services/tenantResolverService.js";
import AppError from "../errors/appError.js";
import ERROR_CODES from "../errors/errorCodes.js";

const mfaTenantContextMiddleware = async (req, res, next) => {
    try {
        if (!req.mfa?.tenantId) {
            return next(new AppError("Tenant MFA context is required", 401, ERROR_CODES.UNAUTHORIZED));
        }

        const { tenant, connection } = await resolveTenant(req.mfa.tenantId);
        req.tenant = tenant;
        req.tenantConnection = connection;
        return next();
    } catch (error) {
        return next(error);
    }
};

export default mfaTenantContextMiddleware;
