import asyncHandler from "../../../core/utils/asyncHandler.js";

import getProjectReportService from "../services/getProjectReportService.js";

const getProjectReportController = asyncHandler(async (req, res) => {
    const report = await getProjectReportService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        managerId: req.query.managerId,
        clientId: req.query.clientId,
        status: req.query.status,
        priority: req.query.priority,
    });

    res.status(200).json({
        success: true,
        message: "Project report fetched successfully",
        data: report,
    });
});

export default getProjectReportController;