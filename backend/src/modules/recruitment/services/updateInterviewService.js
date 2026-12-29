import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { interviewSchema } from "../models/interviewModel.js";
import { applicationSchema } from "../models/applicationModel.js";
import { userSchema } from "../../users/models/userModel.js";

import AppError from "../../../core/errors/appError.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateInterviewService = async ({
    tenantId, tenantConnection, interviewId, applicationId, interviewerId, type, scheduledAt, duration, location, meetingLink, feedback, rating, notes
}) => {
    if (!mongoose.Types.ObjectId.isValid(interviewId)) {
        throw new AppError(
            "Invalid interview ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Interview = getTenantModel(tenantConnection, "Interview", interviewSchema);
    const Application = getTenantModel(tenantConnection, "Application", applicationSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);

    const interview = await Interview.findOne({ _id: interviewId, tenantId });

    if (!interview) {
        throw new AppError(
            "Interview not found",
            404,
            "NOT_FOUND"
        );
    }

    const newApplicationId = applicationId || interview.applicationId;
    const newInterviewerId = interviewerId || interview.interviewerId;

    if (!mongoose.Types.ObjectId.isValid(newApplicationId)) {
        throw new AppError(
            "Invalid application ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (!mongoose.Types.ObjectId.isValid(newInterviewerId)) {
        throw new AppError(
            "Invalid interviewer ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const application = await Application.findOne({ _id: newApplicationId, tenantId });

    if (!application) {
        throw new AppError(
            "Application not found",
            404,
            "NOT_FOUND"
        );
    }

    const interviewer = await User.findOne({ _id: newInterviewerId, tenantId, isActive: true });

    if (!interviewer) {
        throw new AppError(
            "Interviewer not found",
            404,
            "NOT_FOUND"
        );
    }

    if (scheduledAt !== undefined) {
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

        interview.scheduledAt = interviewDate;
    }

    const oldInterviewerId = interview.interviewerId;

    interview.applicationId = newApplicationId;
    interview.interviewerId = newInterviewerId;

    if (type !== undefined) {
        interview.type = type;
    }

    if (duration !== undefined) {
        interview.duration = duration;
    }

    if (location !== undefined) {
        interview.location = location;
    }

    if (meetingLink !== undefined) {
        interview.meetingLink = meetingLink;
    }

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

    if (interviewerId !== undefined && oldInterviewerId.toString() !== newInterviewerId.toString()) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: newInterviewerId,
            title: "Interview Assigned",
            message: `You have been assigned to a ${interview.type} interview.`,
            type: "system",
            referenceId: interview._id,
            referenceType: "Interview"
        });
    }

    return interview;
};

export default updateInterviewService;