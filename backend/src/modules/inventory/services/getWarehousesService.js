import getTenantModel from "../../../core/utils/getTenantModel.js";

import { warehouseSchema } from "../models/warehouseModel.js";

const getWarehousesService = async ({
    tenantId, tenantConnection
}) => {
    const Warehouse = getTenantModel(tenantConnection, "Warehouse", warehouseSchema);

    const warehouses = await Warehouse.find({ tenantId })
        .sort({ createdAt: -1 });

    return warehouses;
};

export default getWarehousesService;