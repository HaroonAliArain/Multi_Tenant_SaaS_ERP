import getTenantModel from "../../../core/utils/getTenantModel.js";

import { supplierSchema } from "../models/supplierModel.js";

const getSuppliersService = async ({
    tenantId, tenantConnection
}) => {
    const Supplier = getTenantModel(tenantConnection, "Supplier", supplierSchema);

    const suppliers = await Supplier.find({ tenantId })
        .sort({ createdAt: -1 });

    return suppliers;
};

export default getSuppliersService;