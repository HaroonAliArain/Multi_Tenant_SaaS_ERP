import AppError from "../errors/appError.js";
import ERROR_CODES from "../errors/errorCodes.js";

import resolveTenant from "../../modules/tenant/services/tenantResolverService.js";
import subscriptionAccessMiddleware from "./subscriptionAccessMiddleware.js";

const checkSubscriptionAccess = subscriptionAccessMiddleware();

const tenantContextMiddleware = async (req, res, next) => {
    try {
        if (!req.user?.tenantId) {
            return next(
                new AppError(
                    "Tenant context requires authentication",
                    401,
                    ERROR_CODES.UNAUTHORIZED
                )
            );
        }

        const { tenant, connection } = await resolveTenant(req.user.tenantId);

        req.tenant = tenant;
        req.tenantId = req.user.tenantId;
        req.tenantConnection = connection;

        return checkSubscriptionAccess(req, res, next);
    } catch (error) {
        next(error);
    }
};

export default tenantContextMiddleware;
