import asyncHandler from "../../../core/utils/asyncHandler.js";

import getInventoryReportService from "../services/getInventoryReportService.js";

const getInventoryReportController = asyncHandler(async (req, res) => {
    const report = await getInventoryReportService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        warehouseId: req.query.warehouseId,
        categoryId: req.query.categoryId,
        supplierId: req.query.supplierId,
        isActive: req.query.isActive,
    });

    res.status(200).json({
        success: true,
        message: "Inventory report fetched successfully",
        data: report,
    });
});

export default getInventoryReportController;