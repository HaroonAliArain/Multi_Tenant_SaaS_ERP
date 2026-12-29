import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { leaveSchema } from "../../leaves/models/leaveModel.js";

import AppError from "../../../core/errors/appError.js";

const getLeaveReportService = async ({
    tenantId, tenantConnection, startDate, endDate, employeeId, leaveType, status
}) => {
    const Leave = getTenantModel(tenantConnection, "Leave", leaveSchema);

    const filter = { tenantId };

    if (employeeId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            throw new AppError(
                "Invalid employee ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.employeeId = employeeId;
    }

    if (leaveType !== undefined) {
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

    if (status !== undefined) {
        const allowedStatuses = [
            "pending",
            "approved",
            "rejected",
            "cancelled",
        ];

        if (!allowedStatuses.includes(status)) {
            throw new AppError(
                "Invalid leave status",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.status = status;
    }

    if (startDate !== undefined || endDate !== undefined) {
        filter.$and = [];

        if (startDate !== undefined) {
            const reportStartDate = new Date(startDate);

            filter.$and.push({ endDate: { $gte: reportStartDate }});
        }

        if (endDate !== undefined) {
            const reportEndDate = new Date(endDate);

            filter.$and.push({ startDate: { $lte: reportEndDate }});
        }
    }

    const leaveRecords = await Leave.find(filter)
        .sort({ startDate: 1 })
        .lean();

    const summary = {
        totalRequests: leaveRecords.length,
        pending: 0,
        approved: 0,
        rejected: 0,
        cancelled: 0,
        totalDays: 0,
        annual: 0,
        sick: 0,
        casual: 0,
        maternity: 0,
        unpaid: 0,
    };

    leaveRecords.forEach((record) => {
        if (record.status === "pending") {
            summary.pending += 1;
        }

        if (record.status === "approved") {
            summary.approved += 1;
        }

        if (record.status === "rejected") {
            summary.rejected += 1;
        }

        if (record.status === "cancelled") {
            summary.cancelled += 1;
        }

        summary.totalDays += record.totalDays || 0;

        if (record.leaveType === "annual") {
            summary.annual += record.totalDays || 0;
        }

        if (record.leaveType === "sick") {
            summary.sick += record.totalDays || 0;
        }

        if (record.leaveType === "casual") {
            summary.casual += record.totalDays || 0;
        }

        if (record.leaveType === "maternity") {
            summary.maternity += record.totalDays || 0;
        }

        if (record.leaveType === "unpaid") {
            summary.unpaid += record.totalDays || 0;
        }
    });

    return {
        filters: {
            startDate: startDate || null,
            endDate: endDate || null,
            employeeId: employeeId || null,
            leaveType: leaveType || null,
            status: status || null,
        },
        summary,
        records: leaveRecords,
    };
};

export default getLeaveReportService;