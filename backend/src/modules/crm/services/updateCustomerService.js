import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { customerSchema } from "../models/customerModel.js";
import { userSchema } from "../../users/models/userModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateCustomerService = async ({
    tenantId, tenantConnection, customerId, name, email, phone, company, address, type, assignedTo, tags, notes
}) => {
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
        throw new AppError(
            "Invalid customer ID",
            400,
            "VALIDATION_ERROR"
        );
    }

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

    if (email && email !== customer.email) {
        const existingCustomer = await Customer.findOne({ tenantId, email, _id: { $ne: customerId }, });

        if (existingCustomer) {
            throw new AppError(
                "Customer with this email already exists",
                409,
                "DUPLICATE_RESOURCE"
            );
        }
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

    const oldAssignedTo = customer.assignedTo?.toString();

    const updateData = {};

    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (company !== undefined) updateData.company = company;
    if (address !== undefined) updateData.address = address;
    if (type !== undefined) updateData.type = type;
    if (assignedTo !== undefined) updateData.assignedTo = assignedTo;
    if (tags !== undefined) updateData.tags = tags;
    if (notes !== undefined) updateData.notes = notes;

    const updatedCustomer = await Customer.findOneAndUpdate(
        { _id: customerId, tenantId },
        { $set: updateData },
        { new: true, runValidators: true }
    );

    if (assignedTo !== undefined && oldAssignedTo !== assignedTo.toString()) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: assignedTo,
            title: "Customer Assigned",
            message: `You have been assigned to customer: ${updatedCustomer.name}.`,
            type: "system",
            referenceId: updatedCustomer._id,
            referenceType: "Customer"
        });
    }

    return updatedCustomer;
};

export default updateCustomerService;