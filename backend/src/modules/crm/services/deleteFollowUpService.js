import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { followUpSchema } from "../models/followUpModel.js";

const deleteFollowUpService = async ({
    tenantId, tenantConnection, followUpId
}) => {
    const FollowUp = getTenantModel(tenantConnection, "FollowUp", followUpSchema);

    if (!mongoose.Types.ObjectId.isValid(followUpId)) {
        throw new AppError(
            "Invalid follow-up ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const followUp = await FollowUp.findOne({ _id: followUpId, tenantId });

    if (!followUp) {
        throw new AppError(
            "Follow-up not found",
            404,
            "NOT_FOUND"
        );
    }

    await FollowUp.deleteOne({ _id: followUpId, tenantId });

    return followUp;
};

export default deleteFollowUpService;