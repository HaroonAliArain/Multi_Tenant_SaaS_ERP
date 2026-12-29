import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import { attendanceSchema } from "../models/attendanceModel.js";

import AppError from "../../../core/errors/appError.js";

const getAttendancesService = async ({
    tenantId, tenantConnection, employeeId, status, date, page = 1, limit = 10,
}) => {
    const Attendance = getTenantModel(tenantConnection, "Attendance", attendanceSchema);

    const filter = { tenantId };

    // Filter by employee.
    if (employeeId) {
        if (!mongoose.isValidObjectId(employeeId)) {
            throw new AppError(
                "Invalid employee ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.employeeId = employeeId;
    }

    // Filter by status.
    if (status) {
        filter.status = status;
    }

    // Filter by exact attendance date.
    if (date) {
        const attendanceDate = new Date(date);

        if (Number.isNaN(attendanceDate.getTime())) {
            throw new AppError(
                "Invalid attendance date",
                400,
                "VALIDATION_ERROR"
            );
        }

        attendanceDate.setUTCHours(0, 0, 0, 0);

        const nextDate = new Date(attendanceDate);
        nextDate.setUTCDate(nextDate.getUTCDate() + 1);

        filter.date = { $gte: attendanceDate, $lt: nextDate };
    }

    const pageNumber = Math.max(Number(page) || 1, 1);
    const limitNumber = Math.min(Math.max(Number(limit) || 10, 1), 100);

    const skip = (pageNumber - 1) * limitNumber;

    const [attendanceRecords, totalRecords] = await Promise.all([
        Attendance.find(filter)
            .sort({ date: -1, createdAt: -1 })
            .skip(skip)
            .limit(limitNumber)
            .lean(),

        Attendance.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalRecords / limitNumber);

    return {
        attendance: attendanceRecords.map((record) => ({
            attendanceId: record._id,
            tenantId: record.tenantId,
            employeeId: record.employeeId,
            date: record.date,
            checkIn: record.checkIn,
            checkOut: record.checkOut,
            totalHours: record.totalHours,
            status: record.status,
            notes: record.notes,
            createdAt: record.createdAt,
            updatedAt: record.updatedAt,
        })),

        pagination: {
            currentPage: pageNumber,
            limit: limitNumber,
            totalRecords,
            totalPages,
            hasNextPage: pageNumber < totalPages,
            hasPreviousPage: pageNumber > 1,
        },
    };
};

export default getAttendancesService;