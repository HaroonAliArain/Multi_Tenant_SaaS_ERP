import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import { leaveSchema } from "../models/leaveModel.js";

import AppError from "../../../core/errors/appError.js";

const deleteLeaveService = async ({
    tenantId, tenantConnection, leaveId
}) => {
    if (!mongoose.Types.ObjectId.isValid(leaveId)) {
        throw new AppError(
            "Invalid leave ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Leave = getTenantModel(tenantConnection, "Leave", leaveSchema);

    const leave = await Leave.findOne({ _id: leaveId, tenantId });

    if (!leave) {
        throw new AppError(
            "Leave not found",
            404,
            "NOT_FOUND"
        );
    }

    if (leave.status !== "pending") {
        throw new AppError(
            "Only pending leave requests can be deleted",
            400,
            "INVALID_OPERATION"
        );
    }

    await Leave.deleteOne({ _id: leaveId, tenantId });

    return leave;
};

export default deleteLeaveService;