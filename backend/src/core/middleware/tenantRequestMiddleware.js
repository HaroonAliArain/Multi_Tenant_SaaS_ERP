import AppError from "../errors/appError.js";
import ERROR_CODES from "../errors/errorCodes.js";

import Tenant from "../../modules/tenant/models/tenantModel.js";
import resolveTenant from "../../modules/tenant/services/tenantResolverService.js";

const tenantRequestMiddleware = async (req, res, next) => {
    try {
        let tenantId = req.body?.tenantId || req.headers["x-tenant-id"] || req.query?.tenantId;

        if (!tenantId || !String(tenantId).trim()) {
            // If tenantId was not provided, check single active tenant
            const activeTenants = await Tenant.find({ status: "active" }).limit(2);
            if (activeTenants.length === 1) {
                tenantId = activeTenants[0].slug || activeTenants[0].tenantId || activeTenants[0]._id.toString();
            } else {
                return next(
                    new AppError(
                        "Tenant ID is required",
                        400,
                        ERROR_CODES.VALIDATION_ERROR
                    )
                );
            }
        }

        const { tenant, connection } = await resolveTenant(tenantId);

        req.tenant = tenant;
        req.tenantConnection = connection;

        next();
    } catch (error) {
        next(error);
    }
};

export default tenantRequestMiddleware;
