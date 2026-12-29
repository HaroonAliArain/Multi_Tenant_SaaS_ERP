import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { interviewSchema } from "../models/interviewModel.js";

import AppError from "../../../core/errors/appError.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateInterviewStatusService = async ({
    tenantId, tenantConnection, interviewId, status, feedback, rating, notes
}) => {
    if (!mongoose.Types.ObjectId.isValid(interviewId)) {
        throw new AppError(
            "Invalid interview ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Interview = getTenantModel(tenantConnection, "Interview", interviewSchema);

    const interview = await Interview.findOne({ _id: interviewId, tenantId });

    if (!interview) {
        throw new AppError(
            "Interview not found",
            404,
            "NOT_FOUND"
        );
    }

    const oldStatus = interview.status;

    interview.status = status;

    if (feedback !== undefined) {
        interview.feedback = feedback;
    }

    if (rating !== undefined) {
        interview.rating = rating;
    }

    if (notes !== undefined) {
        interview.notes = notes;
    }

    await interview.save();

    if (oldStatus !== status) {
        let title;
        let message;

        if (status === "completed") {
            title = "Interview Completed";
            message = "Your interview has been marked as completed.";
        } else if (status === "cancelled") {
            title = "Interview Cancelled";
            message = "Your interview has been cancelled.";
        } else if (status === "rescheduled") {
            title = "Interview Rescheduled";
            message = "Your interview has been rescheduled.";
        } else {
            title = "Interview Status Updated";
            message = `Your interview status has been changed from ${oldStatus} to ${status}.`;
        }

        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: interview.interviewerId,
            title,
            message,
            type: "system",
            referenceId: interview._id,
            referenceType: "Interview"
        });
    }

    return interview;
};

export default updateInterviewStatusService;