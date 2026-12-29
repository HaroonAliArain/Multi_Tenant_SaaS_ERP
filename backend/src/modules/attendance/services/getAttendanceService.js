import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { attendanceSchema } from "../models/attendanceModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";

import AppError from "../../../core/errors/appError.js";

const getAttendanceService = async ({
    attendanceId, tenantId, tenantConnection, userId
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
    const filter = { _id: attendanceId, tenantId };

    if (userId) {
        const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
        const employee = await Employee.findOne({ tenantId, userId }).lean();

        if (!employee) {
            throw new AppError("Attendance record not found", 404, "NOT_FOUND");
        }
        filter.employeeId = employee._id;
    }

    // Find attendance inside authenticated tenant only.
    const attendance = await Attendance.findOne(filter)
        .lean();

    if (!attendance) {
        throw new AppError(
            "Attendance record not found",
            404,
            "NOT_FOUND"
        );
    }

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

export default getAttendanceService;