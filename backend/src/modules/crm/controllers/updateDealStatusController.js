import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateDealStatusService from "../services/updateDealStatusService.js";

const updateDealStatusController = asyncHandler(async (req, res) => {
    const deal = await updateDealStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        dealId: req.params.id,
        stage: req.body.stage,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Deal stage updated successfully",
        data: deal,
    });
});

export default updateDealStatusController;