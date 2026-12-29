import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { interviewSchema } from "../models/interviewModel.js";

import AppError from "../../../core/errors/appError.js";

const deleteInterviewService = async ({
    tenantId, tenantConnection, interviewId
}) => {
    if (!mongoose.Types.ObjectId.isValid(interviewId)) {
        throw new AppError(
            "Invalid interview ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Interview = getTenantModel(tenantConnection, "Interview", interviewSchema);

    const interview = await Interview.findOneAndDelete({ _id: interviewId, tenantId });

    if (!interview) {
        throw new AppError(
            "Interview not found",
            404,
            "NOT_FOUND"
        );
    }

    return interview;
};

export default deleteInterviewService;