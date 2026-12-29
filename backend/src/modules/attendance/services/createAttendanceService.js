import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { attendanceSchema } from "../models/attendanceModel.js";

import { employeeSchema } from "../../employees/models/employeeModel.js";

import AppError from "../../../core/errors/appError.js";

const createAttendanceService = async ({
    tenantId, tenantConnection, employeeId, date, checkIn, checkOut, status, notes
}) => {
    const Attendance = getTenantModel(tenantConnection, "Attendance", attendanceSchema);
    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);

    // Validate Employee ID.
    if (!mongoose.isValidObjectId(employeeId)) {
        throw new AppError(
            "Invalid employee ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    // Validate date.
    const attendanceDate = new Date(date);

    if (Number.isNaN(attendanceDate.getTime())) {
        throw new AppError(
            "Invalid attendance date",
            400,
            "VALIDATION_ERROR"
        );
    }

    // Validate check-in.
    let parsedCheckIn = null;

    if (checkIn) {
        parsedCheckIn = new Date(checkIn);

        if (Number.isNaN(parsedCheckIn.getTime())) {
            throw new AppError(
                "Invalid check-in time",
                400,
                "VALIDATION_ERROR"
            );
        }
    }

    // Validate check-out.
    let parsedCheckOut = null;

    if (checkOut) {
        parsedCheckOut = new Date(checkOut);

        if (Number.isNaN(parsedCheckOut.getTime())) {
            throw new AppError(
                "Invalid check-out time",
                400,
                "VALIDATION_ERROR"
            );
        }
    }

    // Check that check-out is after check-in.
    if (parsedCheckIn && parsedCheckOut) {
        if (parsedCheckOut <= parsedCheckIn) {
            throw new AppError(
                "Check-out time must be after check-in time",
                400,
                "VALIDATION_ERROR"
            );
        }
    }

    // Find employee inside the authenticated tenant.
    const employee = await Employee.findOne({ _id: employeeId, tenantId });

    if (!employee) {
        throw new AppError(
            "Employee not found",
            404,
            "NOT_FOUND"
        );
    }

    // Attendance should not be created for an inactive employee.
    if (employee.status !== "active") {
        throw new AppError(
            "Attendance cannot be created for an inactive employee",
            400,
            "VALIDATION_ERROR"
        );
    }

    // Normalize date to the beginning of the attendance day.
    attendanceDate.setUTCHours(0, 0, 0, 0);

    // Prevent duplicate attendance for the same employee and date.
    const existingAttendance = await Attendance.findOne({ tenantId, employeeId, date: attendanceDate });

    if (existingAttendance) {
        throw new AppError(
            "Attendance already exists for this employee on this date",
            409,
            "CONFLICT"
        );
    }

    // Calculate total hours.
    let totalHours = 0;

    if (parsedCheckIn && parsedCheckOut) {
        const milliseconds = parsedCheckOut.getTime() - parsedCheckIn.getTime();

        totalHours = Number((milliseconds / (1000 * 60 * 60)).toFixed(2));
    }

    // Create Attendance.
    const attendance = await Attendance.create({
        tenantId,
        employeeId,
        date: attendanceDate,
        checkIn: parsedCheckIn,
        checkOut: parsedCheckOut,
        totalHours,
        status,
        notes: notes || "",
    });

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

export default createAttendanceService;