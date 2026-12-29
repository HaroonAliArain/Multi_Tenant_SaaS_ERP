import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import { attendanceSchema } from "../models/attendanceModel.js";

import AppError from "../../../core/errors/appError.js";

const updateAttendanceService = async ({
    attendanceId, tenantId, tenantConnection, data
}) => {
    // Validate attendance ID.
    if (!mongoose.isValidObjectId(attendanceId)) {
        throw new AppError(
            "Invalid attendance ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Attendance = getTenantModel(tenantConnection, "Attendance", attendanceSchema);

    // Find attendance inside authenticated tenant.
    const attendance = await Attendance.findOne({ _id: attendanceId, tenantId });

    if (!attendance) {
        throw new AppError(
            "Attendance record not found",
            404,
            "NOT_FOUND"
        );
    }

    const { date, checkIn, checkOut, status, notes } = data;

    // Prepare updated values.
    const updatedDate = date !== undefined ? new Date(date) : attendance.date;
    const updatedCheckIn = checkIn !== undefined ? checkIn ? new Date(checkIn) : null : attendance.checkIn;
    const updatedCheckOut = checkOut !== undefined ? checkOut ? new Date(checkOut) : null : attendance.checkOut;

    // Validate dates.
    if (Number.isNaN(updatedDate.getTime()) ||
        (updatedCheckIn && Number.isNaN(updatedCheckIn.getTime())) ||
        (updatedCheckOut && Number.isNaN(updatedCheckOut.getTime()))
    ) {
        throw new AppError(
            "Invalid attendance date or time",
            400,
            "VALIDATION_ERROR"
        );
    }

    // Check-in cannot be after check-out.
    if (updatedCheckIn && updatedCheckOut && updatedCheckIn >= updatedCheckOut) {
        throw new AppError(
            "Check-in time must be earlier than check-out time",
            400,
            "VALIDATION_ERROR"
        );
    }

    // Prevent duplicate attendance for the same employee and date.
    const startOfDay = new Date(updatedDate);
    startOfDay.setUTCHours(0, 0, 0, 0);

    const endOfDay = new Date(startOfDay);
    endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);

    const duplicateAttendance = await Attendance.findOne({
        tenantId,
        employeeId: attendance.employeeId,
        date: { $gte: startOfDay, $lt: endOfDay },
        _id: { $ne: attendance._id },
    });

    if (duplicateAttendance) {
        throw new AppError(
            "Attendance already exists for this employee on this date",
            409,
            "CONFLICT"
        );
    }

    // Recalculate total hours.
    let totalHours = attendance.totalHours;

    if (updatedCheckIn && updatedCheckOut) {
        const milliseconds = updatedCheckOut.getTime() - updatedCheckIn.getTime();
        totalHours = Number((milliseconds / (1000 * 60 * 60)).toFixed(2));
    } else {
        totalHours = 0;
    }

    // Update only allowed fields.
    attendance.date = updatedDate;
    attendance.checkIn = updatedCheckIn;
    attendance.checkOut = updatedCheckOut;
    attendance.totalHours = totalHours;

    if (status !== undefined) {
        attendance.status = status;
    }

    if (notes !== undefined) {
        attendance.notes = notes;
    }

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

export default updateAttendanceService;