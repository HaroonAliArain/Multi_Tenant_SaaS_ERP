import Tenant from "../../tenant/models/tenantModel.js";

const getTenants = async () => {
    const tenants = await Tenant.find({})
        .select("tenantId companyName slug databaseName status plan createdAt updatedAt")
        .sort({ createdAt: -1 })
        .lean();

    return { tenants, total: tenants.length };
};

export default getTenants;