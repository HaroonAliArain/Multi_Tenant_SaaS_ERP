import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createDealService from "../services/createDealService.js";

const createDealController = asyncHandler(async (req, res) => {
    const deal = await createDealService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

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
        statusCode: 201,
        message: "Deal created successfully",
        data: deal,
    });
});

export default createDealController;