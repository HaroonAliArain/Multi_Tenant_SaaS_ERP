import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateDealService from "../services/updateDealService.js";

const updateDealController = asyncHandler(async (req, res) => {
    const deal = await updateDealService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        dealId: req.params.id,
        title: req.body.title,
        customerId: req.body.customerId,
        assignedTo: req.body.assignedTo,
        value: req.body.value,
        currency: req.body.currency,
        stage: req.body.stage,
        expectedCloseDate: req.body.expectedCloseDate,
        probability: req.body.probability,
        notes: req.body.notes,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Deal updated successfully",
        data: deal,
    });
});

export default updateDealController;