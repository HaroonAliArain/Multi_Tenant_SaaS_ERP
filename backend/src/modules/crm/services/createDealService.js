import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { dealSchema } from "../models/dealModel.js";
import { customerSchema } from "../models/customerModel.js";
import { userSchema } from "../../users/models/userModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const createDealService = async ({
    tenantId, tenantConnection, title, customerId, assignedTo, value, currency, stage, expectedCloseDate, probability, notes
}) => {
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
        throw new AppError(
            "Invalid customer ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Deal = getTenantModel(tenantConnection, "Deal", dealSchema);
    const Customer = getTenantModel(tenantConnection, "Customer", customerSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);

    const customer = await Customer.findOne({ _id: customerId, tenantId });

    if (!customer) {
        throw new AppError(
            "Customer not found",
            404,
            "NOT_FOUND"
        );
    }

    if (assignedTo) {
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
    }

    const deal = await Deal.create({
        tenantId,
        title,
        customerId,
        assignedTo,
        value,
        currency,
        stage,
        expectedCloseDate,
        probability,
        notes,
    });

    if (assignedTo) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: assignedTo,
            title: "New Deal Assigned",
            message: `You have been assigned a new deal: ${deal.title}.`,
            type: "system",
            referenceId: deal._id,
            referenceType: "Deal"
        });
    }

    return deal;
};

export default createDealService;