import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { customerSchema } from "../models/customerModel.js";

const deleteCustomerService = async ({
    tenantId, tenantConnection, customerId
}) => {
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
        throw new AppError(
            "Invalid customer ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Customer = getTenantModel(tenantConnection, "Customer", customerSchema);

    const customer = await Customer.findOneAndDelete({ _id: customerId, tenantId });

    if (!customer) {
        throw new AppError(
            "Customer not found",
            404,
            "NOT_FOUND"
        );
    }

    return customer;
};

export default deleteCustomerService;