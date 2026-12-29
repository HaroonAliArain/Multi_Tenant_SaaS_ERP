import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import { leaveSchema } from "../models/leaveModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import AppError from "../../../core/errors/appError.js";

const getLeavesService = async ({
    tenantId,
    tenantConnection,
    status,
    leaveType,
    employeeId,
    userId,
    page,
    limit,
    startDate,
    endDate,
}) => {
    const Leave = getTenantModel(tenantConnection, "Leave", leaveSchema);

    const filter = { tenantId };

    if (status) {
        const allowedStatuses = ["pending", "approved", "rejected", "cancelled"];

        if (!allowedStatuses.includes(status)) {
            throw new AppError(
                "Invalid leave status",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.status = status;
    }

    if (leaveType) {
        const allowedLeaveTypes = ["annual", "sick", "casual", "maternity", "unpaid"];

        if (!allowedLeaveTypes.includes(leaveType)) {
            throw new AppError(
                "Invalid leave type",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.leaveType = leaveType;
    }

    if (userId) {
        const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
        const employee = await Employee.findOne({ tenantId, userId }).lean();

        if (!employee) {
            throw new AppError("Employee profile not found", 404, "NOT_FOUND");
        }

        filter.employeeId = employee._id;
    } else if (employeeId) {
        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            throw new AppError(
                "Invalid employee ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.employeeId = employeeId;
    }

    if (startDate || endDate) {
        filter.startDate = {};
        if (startDate) {
            filter.startDate.$gte = new Date(startDate);
        }
        if (endDate) {
            filter.startDate.$lte = new Date(endDate);
        }
    }

    const isPaginated = page !== undefined || limit !== undefined;
    const currentPage = Math.max(Number(page) || 1, 1);
    const currentLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const skip = (currentPage - 1) * currentLimit;

    let query = Leave.find(filter).sort({ appliedAt: -1 });

    if (isPaginated && typeof query.skip === "function" && typeof query.limit === "function") {
        query = query.skip(skip).limit(currentLimit);
    }

    const leaves = await query;

    if (isPaginated) {
        const totalLeaves = Leave.countDocuments ? await Leave.countDocuments(filter) : leaves.length;
        return {
            leaves,
            pagination: {
                totalLeaves,
                totalPages: Math.ceil(totalLeaves / currentLimit) || 1,
                currentPage,
                limit: currentLimit,
            },
        };
    }

    return leaves;
};

export default getLeavesService;
