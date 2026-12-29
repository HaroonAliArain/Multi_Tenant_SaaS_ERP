import mongoose from "mongoose";
import Tenant from "../models/tenantModel.js";
import { getTenantConnection } from "../../../config/tenantDb.js";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

const resolveTenant = async (tenantId) => {
    if (!tenantId) {
        throw new AppError(
            "Tenant ID is required",
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    // 1. Direct tenantId query (strictly preserving unit test mock compatibility)
    let tenant = await Tenant.findOne({ tenantId });

    const str = String(tenantId).trim();

    // 2. Lookup by slug (case-insensitive)
    if (!tenant) {
        tenant = await Tenant.findOne({ slug: str.toLowerCase() });
    }

    // 3. Lookup by companyName, name, or contactEmail
    if (!tenant) {
        const escaped = str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        tenant = await Tenant.findOne({
            $or: [
                { companyName: { $regex: new RegExp(`^${escaped}$`, "i") } },
                { name: { $regex: new RegExp(`^${escaped}$`, "i") } },
                { companyName: { $regex: new RegExp(escaped, "i") } },
                { contactEmail: { $regex: new RegExp(`^${escaped}$`, "i") } },
            ],
        });
    }

    // 4. Lookup by ObjectId
    if (!tenant && mongoose.Types.ObjectId.isValid(str)) {
        tenant = await Tenant.findOne({ _id: str });
    }

    if (!tenant) {
        throw new AppError(
            "Tenant not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    if (tenant.status !== "active") {
        throw new AppError(
            "Tenant is not active",
            403,
            ERROR_CODES.FORBIDDEN
        );
    }

    const dbName = tenant.databaseName || `tenant_${tenant._id || tenant.tenantId}`;
    const connection = await getTenantConnection(dbName);

    return { tenant, connection };
};

export default resolveTenant;
