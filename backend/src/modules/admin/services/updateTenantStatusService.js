import Tenant from "../../tenant/models/tenantModel.js";
import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import { recordAdminAuditLog } from "./adminAuditLogService.js";

const updateTenantStatus = async (tenantId, status, adminUser = null) => {
    const tenant = await Tenant.findOne({ tenantId });

    if (!tenant) {
        throw new AppError(
            "Tenant not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    const previousStatus = tenant.status;
    tenant.status = status;

    await tenant.save();

    if (adminUser) {
        await recordAdminAuditLog({
            adminId: adminUser.adminId || adminUser._id || adminUser.id,
            adminEmail: adminUser.email,
            action: "TENANT_STATUS_CHANGED",
            targetType: "tenant",
            targetId: tenantId,
            details: { previousStatus, newStatus: status },
        });
    }

    return {
        tenantId: tenant.tenantId,
        companyName: tenant.companyName,
        slug: tenant.slug,
        databaseName: tenant.databaseName,
        status: tenant.status,
        plan: tenant.plan,
        updatedAt: tenant.updatedAt,
    };
};

export default updateTenantStatus;
