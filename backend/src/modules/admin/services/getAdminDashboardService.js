import Tenant from "../../tenant/models/tenantModel.js";

const getAdminDashboard = async () => {
    const [totalTenants, activeTenants, pendingTenants, suspendedTenants, deletedTenants] = await Promise.all([
        Tenant.countDocuments(),
        Tenant.countDocuments({ status: "active" }),
        Tenant.countDocuments({ status: "pending" }),
        Tenant.countDocuments({ status: "suspended" }),
        Tenant.countDocuments({ status: "deleted" }),
    ]);

    return {
        tenants: {
            total: totalTenants,
            active: activeTenants,
            pending: pendingTenants,
            suspended: suspendedTenants,
            deleted: deletedTenants,
        },
    };
};

export default getAdminDashboard;