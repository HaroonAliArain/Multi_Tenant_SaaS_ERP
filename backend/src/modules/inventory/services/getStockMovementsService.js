import getTenantModel from "../../../core/utils/getTenantModel.js";

import { stockMovementSchema } from "../models/stockMovementModel.js";

const getStockMovementsService = async ({
    tenantId, tenantConnection
}) => {
    const StockMovement = getTenantModel(tenantConnection, "StockMovement", stockMovementSchema);

    const stockMovements = await StockMovement.find({ tenantId })
        .sort({ createdAt: -1 });

    return stockMovements;
};

export default getStockMovementsService;
