import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import { leaveSchema } from "../models/leaveModel.js";

import AppError from "../../../core/errors/appError.js";

import { employeeSchema } from "../../employees/models/employeeModel.js";
import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateLeaveStatusService = async ({
    tenantId, tenantConnection, leaveId, status, approvalNote, userId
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
            "Only pending leave requests can change status",
            400,
            "INVALID_OPERATION"
        );
    }

    if (status === "approved" && approvalNote && approvalNote.trim().length === 0) {
        throw new AppError(
            "Approval note cannot be empty",
            400,
            "VALIDATION_ERROR"
        );
    }

    leave.status = status;
    leave.approvedBy = userId;
    leave.approvalNote = approvalNote?.trim() || null;

    await leave.save();

    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);

    const employee = await Employee.findOne({ _id: leave.employeeId, tenantId });

    if (!employee) {
        throw new AppError(
            "Employee associated with leave not found",
            404,
            "NOT_FOUND"
        );
    }

    const notificationTitle = status === "approved" ? "Leave Request Approved" : "Leave Request Rejected";
    const notificationMessage = status === "approved" ? "Your leave request has been approved." : "Your leave request has been rejected.";

    await createNotificationService({
        tenantId,
        tenantConnection,
        userId: employee.userId,
        title: notificationTitle,
        message: notificationMessage,
        type: "leave",
        referenceId: leave._id,
        referenceType: "Leave",
    });

    return leave;
};

export default updateLeaveStatusService;