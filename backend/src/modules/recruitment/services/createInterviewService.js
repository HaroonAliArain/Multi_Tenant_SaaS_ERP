import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { interviewSchema } from "../models/interviewModel.js";
import { applicationSchema } from "../models/applicationModel.js";
import { userSchema } from "../../users/models/userModel.js";

import AppError from "../../../core/errors/appError.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const createInterviewService = async ({
    tenantId, tenantConnection, applicationId, interviewerId, type, scheduledAt, duration, location, meetingLink, status, feedback, rating, notes
}) => {
    if (!mongoose.Types.ObjectId.isValid(applicationId)) {
        throw new AppError(
            "Invalid application ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (!mongoose.Types.ObjectId.isValid(interviewerId)) {
        throw new AppError(
            "Invalid interviewer ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Interview = getTenantModel(tenantConnection, "Interview", interviewSchema);
    const Application = getTenantModel(tenantConnection, "Application", applicationSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);

    const application = await Application.findOne({ _id: applicationId, tenantId });

    if (!application) {
        throw new AppError(
            "Application not found",
            404,
            "NOT_FOUND"
        );
    }

    const interviewer = await User.findOne({ _id: interviewerId, tenantId, isActive: true });

    if (!interviewer) {
        throw new AppError(
            "Interviewer not found",
            404,
            "NOT_FOUND"
        );
    }

    const interviewDate = new Date(scheduledAt);

    if (Number.isNaN(interviewDate.getTime())) {
        throw new AppError(
            "Invalid scheduled date",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (interviewDate <= new Date()) {
        throw new AppError(
            "Interview must be scheduled for a future date",
            400,
            "VALIDATION_ERROR"
        );
    }

    const interview = await Interview.create({
        tenantId,
        applicationId,
        interviewerId,
        type,
        scheduledAt: interviewDate,
        duration,
        location,
        meetingLink,
        status,
        feedback,
        rating,
        notes,
    });

    await createNotificationService({
        tenantId,
        tenantConnection,
        userId: interviewerId,
        title: "New Interview Scheduled",
        message: `A new ${type} interview has been scheduled for you.`,
        type: "system",
        referenceId: interview._id,
        referenceType: "Interview"
    });

    return interview;
};

export default createInterviewService;