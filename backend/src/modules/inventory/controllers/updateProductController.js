import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateProductService from "../services/updateProductService.js";

const updateProductController = asyncHandler(async (req, res) => {
    const product = await updateProductService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        productId: req.params.id,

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
        statusCode: 200,
        message: "Product updated successfully",
        data: product,
    });
});

export default updateProductController;
