import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createProductService from "../services/createProductService.js";

const createProductController = asyncHandler(async (req, res) => {
    const product = await createProductService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

        name: req.body.name,
        description: req.body.description,
        sku: req.body.sku,
        categoryId: req.body.categoryId,
        warehouseId: req.body.warehouseId,
        supplierId: req.body.supplierId,
        unitPrice: req.body.unitPrice,
        costPrice: req.body.costPrice,
        quantity: req.body.quantity,
        lowStockAlert: req.body.lowStockAlert,
        unit: req.body.unit,
        images: req.body.images,
        isActive: req.body.isActive,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Product created successfully",
        data: product,
    });
});

export default createProductController;
