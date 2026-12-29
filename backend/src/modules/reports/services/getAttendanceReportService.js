import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { attendanceSchema } from "../../attendance/models/attendanceModel.js";

import AppError from "../../../core/errors/appError.js";

const getAttendanceReportService = async ({
    tenantId, tenantConnection, startDate, endDate, employeeId, status
}) => {
    const Attendance = getTenantModel(tenantConnection, "Attendance", attendanceSchema);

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

    if (status !== undefined) {
        filter.status = status;
    }

    if (startDate !== undefined || endDate !== undefined) {
        filter.date = {};

        if (startDate !== undefined) {
            filter.date.$gte = new Date(startDate);
        }

        if (endDate !== undefined) {
            filter.date.$lte = new Date(endDate);
        }
    }

    const attendanceRecords = await Attendance.find(filter)
        .sort({ date: 1 })
        .lean();

    const summary = {
        totalRecords: attendanceRecords.length,
        present: 0,
        absent: 0,
        late: 0,
        halfDay: 0,
        onLeave: 0,
        totalHours: 0,
    };

    attendanceRecords.forEach((record) => {
        if (record.status === "present") {
            summary.present += 1;
        }

        if (record.status === "absent") {
            summary.absent += 1;
        }

        if (record.status === "late") {
            summary.late += 1;
        }

        if (record.status === "half_day") {
            summary.halfDay += 1;
        }

        if (record.status === "on_leave") {
            summary.onLeave += 1;
        }

        summary.totalHours += record.totalHours || 0;
    });

    return {
        filters: {
            startDate: startDate || null,
            endDate: endDate || null,
            employeeId: employeeId || null,
            status: status || null,
        },
        summary,
        records: attendanceRecords,
    };
};

export default getAttendanceReportService;