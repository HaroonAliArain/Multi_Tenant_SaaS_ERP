import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { followUpSchema } from "../models/followUpModel.js";
import { customerSchema } from "../models/customerModel.js";
import { dealSchema } from "../models/dealModel.js";
import { userSchema } from "../../users/models/userModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateFollowUpService = async ({
    tenantId, tenantConnection, followUpId, customerId, dealId, assignedTo, type, subject, description, scheduledAt, notes
}) => {
    const FollowUp = getTenantModel(tenantConnection, "FollowUp", followUpSchema);
    const Customer = getTenantModel(tenantConnection, "Customer", customerSchema);
    const Deal = getTenantModel(tenantConnection, "Deal", dealSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);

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

    const oldAssignedTo = followUp.assignedTo?.toString();

    if (customerId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(customerId)) {
            throw new AppError(
                "Invalid customer ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        const customer = await Customer.findOne({ _id: customerId, tenantId });

        if (!customer) {
            throw new AppError(
                "Customer not found",
                404,
                "NOT_FOUND"
            );
        }

        followUp.customerId = customerId;
    }

    if (dealId !== undefined) {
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

        followUp.dealId = dealId;
    }

    if (assignedTo !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
            throw new AppError(
                "Invalid assigned user ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        const user = await User.findOne({ _id: assignedTo, tenantId });

        if (!user) {
            throw new AppError(
                "Assigned user not found",
                404,
                "NOT_FOUND"
            );
        }

        followUp.assignedTo = assignedTo;
    }

    if (type !== undefined) followUp.type = type;
    if (subject !== undefined) followUp.subject = subject;
    if (description !== undefined) followUp.description = description;
    if (scheduledAt !== undefined) followUp.scheduledAt = scheduledAt;
    if (notes !== undefined) followUp.notes = notes;

    await followUp.save();

    if (assignedTo !== undefined && oldAssignedTo !== assignedTo.toString()) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: assignedTo,
            title: "Follow-Up Assigned",
            message: `You have been assigned to follow-up: ${followUp.subject}.`,
            type: "system",
            referenceId: followUp._id,
            referenceType: "FollowUp"
        });
    }

    return followUp;
};

export default updateFollowUpService;