import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { attendanceSchema } from "../models/attendanceModel.js";

import AppError from "../../../core/errors/appError.js";

const updateAttendanceStatusService = async ({
    attendanceId, tenantId, tenantConnection, status
}) => {
    // Validate Attendance ID.
    if (!mongoose.isValidObjectId(attendanceId)) {
        throw new AppError(
            "Invalid attendance ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Attendance = getTenantModel(tenantConnection, "Attendance", attendanceSchema);

    // Find attendance inside authenticated tenant only.
    const attendance = await Attendance.findOne({ _id: attendanceId, tenantId });

    if (!attendance) {
        throw new AppError(
            "Attendance record not found",
            404,
            "NOT_FOUND"
        );
    }

    // Update status.
    attendance.status = status;

    await attendance.save();

    return {
        attendanceId: attendance._id,
        tenantId: attendance.tenantId,
        employeeId: attendance.employeeId,
        date: attendance.date,
        checkIn: attendance.checkIn,
        checkOut: attendance.checkOut,
        totalHours: attendance.totalHours,
        status: attendance.status,
        notes: attendance.notes,
        createdAt: attendance.createdAt,
        updatedAt: attendance.updatedAt,
    };
};

export default updateAttendanceStatusService;