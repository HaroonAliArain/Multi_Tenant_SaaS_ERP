import getTenantModel from "../../../core/utils/getTenantModel.js";

import { stockSchema } from "../models/stockModel.js";

const getStocksService = async ({
    tenantId, tenantConnection
}) => {
    const Stock = getTenantModel(tenantConnection, "Stock", stockSchema);

    const stocks = await Stock.find({ tenantId })
        .sort({ createdAt: -1 });

    return stocks;
};

export default getStocksService;
