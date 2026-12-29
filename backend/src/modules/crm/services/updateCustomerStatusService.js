import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { customerSchema } from "../models/customerModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateCustomerStatusService = async ({
    tenantId, tenantConnection, customerId, status
}) => {
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
        throw new AppError(
            "Invalid customer ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Customer = getTenantModel(tenantConnection, "Customer", customerSchema);

    const customer = await Customer.findOne(
        { _id: customerId, tenantId }
    );

    if (!customer) {
        throw new AppError(
            "Customer not found",
            404,
            "NOT_FOUND"
        );
    }

    const oldStatus = customer.status;

    customer.status = status;

    await customer.save();

    if (oldStatus !== status && customer.assignedTo) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: customer.assignedTo,
            title: "Customer Status Updated",
            message: `The status of customer "${customer.name}" has been changed to ${status}.`,
            type: "system",
            referenceId: customer._id,
            referenceType: "Customer"
        });
    }

    return customer;
};

export default updateCustomerStatusService;