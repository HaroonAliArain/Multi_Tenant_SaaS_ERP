import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { followUpSchema } from "../models/followUpModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateFollowUpStatusService = async ({
    tenantId, tenantConnection, followUpId, status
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

    const oldStatus = followUp.status;

    followUp.status = status;

    if (status === "completed") {
        followUp.completedAt = new Date();
    } else {
        followUp.completedAt = null;
    }

    await followUp.save();

    if (oldStatus !== status && followUp.assignedTo) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: followUp.assignedTo,
            title: "Follow-Up Status Updated",
            message: `The status of follow-up "${followUp.subject}" has been changed to ${status}.`,
            type: "system",
            referenceId: followUp._id,
            referenceType: "FollowUp"
        });
    }

    return followUp;
};

export default updateFollowUpStatusService;