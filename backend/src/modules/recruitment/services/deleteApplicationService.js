import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { applicationSchema } from "../models/applicationModel.js";

import AppError from "../../../core/errors/appError.js";

const deleteApplicationService = async ({
    tenantId, tenantConnection, applicationId
}) => {
    if (!mongoose.Types.ObjectId.isValid(applicationId)) {
        throw new AppError(
            "Invalid application ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Application = getTenantModel(tenantConnection, "Application", applicationSchema);

    const application = await Application.findOneAndDelete({ _id: applicationId, tenantId });

    if (!application) {
        throw new AppError(
            "Application not found",
            404,
            "NOT_FOUND"
        );
    }

    return application;
};

export default deleteApplicationService;