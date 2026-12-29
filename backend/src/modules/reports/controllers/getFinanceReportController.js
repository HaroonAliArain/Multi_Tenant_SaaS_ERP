import asyncHandler from "../../../core/utils/asyncHandler.js";

import getFinanceReportService from "../services/getFinanceReportService.js";

const getFinanceReportController = asyncHandler(async (req, res) => {
    const report = await getFinanceReportService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        startDate: req.query.startDate,
        endDate: req.query.endDate,
        type: req.query.type,
        category: req.query.category,
        status: req.query.status,
        paymentMethod: req.query.paymentMethod,
    });

    res.status(200).json({
        success: true,
        message: "Finance report fetched successfully",
        data: report,
    });
});

export default getFinanceReportController;