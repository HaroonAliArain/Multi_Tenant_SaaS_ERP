import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { dealSchema } from "../models/dealModel.js";

const deleteDealService = async ({
    tenantId, tenantConnection, dealId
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

    await Deal.deleteOne({ _id: dealId, tenantId });

    return deal;
};

export default deleteDealService;