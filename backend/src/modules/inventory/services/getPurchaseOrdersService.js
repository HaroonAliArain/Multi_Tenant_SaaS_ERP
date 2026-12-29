import getTenantModel from "../../../core/utils/getTenantModel.js";

import { purchaseOrderSchema } from "../models/purchaseOrderModel.js";

const getPurchaseOrdersService = async ({
    tenantId, tenantConnection
}) => {
    const PurchaseOrder = getTenantModel(tenantConnection, "PurchaseOrder", purchaseOrderSchema);

    const purchaseOrders = await PurchaseOrder.find({ tenantId })
        .sort({ orderDate: -1, createdAt: -1 });

    return purchaseOrders;
};

export default getPurchaseOrdersService;
