import asyncHandler from "../../../core/utils/asyncHandler.js";

import getRecruitmentReportService from "../services/getRecruitmentReportService.js";

const getRecruitmentReportController = asyncHandler(async (req, res) => {
    const report = await getRecruitmentReportService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    res.status(200).json({
        success: true,
        message: "Recruitment report fetched successfully",
        data: report,
    });
});

export default getRecruitmentReportController;