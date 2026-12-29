import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { customerSchema } from "../models/customerModel.js";
import { userSchema } from "../../users/models/userModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const createCustomerService = async ({
    tenantId, tenantConnection, name, email, phone, company, address, type, status, assignedTo, tags, notes
}) => {
    const Customer = getTenantModel(tenantConnection, "Customer", customerSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);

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

    const existingCustomer = await Customer.findOne({ tenantId, email });

    if (existingCustomer) {
        throw new AppError(
            "Customer with this email already exists",
            409,
            "DUPLICATE_RESOURCE"
        );
    }

    const customer = await Customer.create({
        tenantId,
        name,
        email,
        phone,
        company,
        address,
        type,
        status,
        assignedTo,
        tags,
        notes,
    });

    if (assignedTo) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: assignedTo,
            title: "New Customer Assigned",
            message: `You have been assigned a new customer: ${customer.name}.`,
            type: "system",
            referenceId: customer._id,
            referenceType: "Customer"
        });
    }

    return customer;
};

export default createCustomerService;