import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { dealSchema } from "../models/dealModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateDealStatusService = async ({
    tenantId, tenantConnection, dealId, stage
}) => {
    const Deal = getTenantModel(tenantConnection, "Deal", dealSchema);

    if (!mongoose.Types.ObjectId.isValid(dealId)) {
        throw new AppError(
            "Invalid deal ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const deal = await Deal.findOne({ _id: dealId, tenantId });

    if (!deal) {
        throw new AppError(
            "Deal not found",
            404,
            "NOT_FOUND"
        );
    }

    const oldStage = deal.stage;
    deal.stage = stage;

    await deal.save();

    if (oldStage !== stage && deal.assignedTo) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: deal.assignedTo,
            title: "Deal Stage Updated",
            message: `The stage of deal "${deal.title}" has been changed to ${stage}.`,
            type: "system",
            referenceId: deal._id,
            referenceType: "Deal"
        });
    }

    return deal;
};

export default updateDealStatusService;