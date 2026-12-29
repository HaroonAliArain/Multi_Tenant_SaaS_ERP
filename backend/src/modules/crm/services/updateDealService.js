import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { dealSchema } from "../models/dealModel.js";
import { customerSchema } from "../models/customerModel.js";
import { userSchema } from "../../users/models/userModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateDealService = async ({
    tenantId, tenantConnection, dealId, title, customerId, assignedTo, value, currency, stage, expectedCloseDate, probability, notes
}) => {
    const Deal = getTenantModel(tenantConnection, "Deal", dealSchema);
    const Customer = getTenantModel(tenantConnection, "Customer", customerSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);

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

    const oldAssignedTo = deal.assignedTo?.toString();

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

        deal.customerId = customerId;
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

        deal.assignedTo = assignedTo;
    }

    if (title !== undefined) deal.title = title;
    if (value !== undefined) deal.value = value;
    if (currency !== undefined) deal.currency = currency;
    if (stage !== undefined) deal.stage = stage;
    if (expectedCloseDate !== undefined) deal.expectedCloseDate = expectedCloseDate;
    if (probability !== undefined) deal.probability = probability;
    if (notes !== undefined) deal.notes = notes;

    await deal.save();

    if (assignedTo !== undefined && oldAssignedTo !== assignedTo.toString()) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: assignedTo,
            title: "Deal Assigned",
            message: `You have been assigned to deal: ${deal.title}.`,
            type: "system",
            referenceId: deal._id,
            referenceType: "Deal"
        });
    }

    return deal;
};

export default updateDealService;