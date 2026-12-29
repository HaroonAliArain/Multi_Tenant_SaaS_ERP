import getTenantModel from "../../../core/utils/getTenantModel.js";
import { attendanceSchema } from "../models/attendanceModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import AppError from "../../../core/errors/appError.js";

const checkInService = async ({ tenantId, tenantConnection, userId, now = new Date() }) => {
    if (!userId) {
        throw new AppError("Authenticated user ID is required", 401, "UNAUTHORIZED");
    }

    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const Attendance = getTenantModel(tenantConnection, "Attendance", attendanceSchema);
    const employee = await Employee.findOne({ tenantId, userId });

    if (!employee || employee.status !== "active") {
        throw new AppError("Active employee profile not found", 404, "NOT_FOUND");
    }

    const checkIn = new Date(now);
    if (Number.isNaN(checkIn.getTime())) {
        throw new AppError("Invalid check-in time", 400, "VALIDATION_ERROR");
    }
    const date = new Date(checkIn);
    date.setUTCHours(0, 0, 0, 0);

    const existingAttendance = await Attendance.findOne({
        tenantId,
        employeeId: employee._id,
        date,
    });

    if (existingAttendance) {
        throw new AppError("Attendance already exists for today", 409, "CONFLICT");
    }

    let attendance;
    try {
        attendance = await Attendance.create({
            tenantId,
            employeeId: employee._id,
            date,
            checkIn,
            checkOut: null,
            totalHours: 0,
            status: "present",
            notes: "",
        });
    } catch (error) {
        if (error.code === 11000) {
            throw new AppError("Attendance already exists for today", 409, "CONFLICT");
        }
        throw error;
    }

    return {
        attendanceId: attendance._id,
        employeeId: attendance.employeeId,
        date: attendance.date,
        checkIn: attendance.checkIn,
        checkOut: attendance.checkOut,
        totalHours: attendance.totalHours,
        status: attendance.status,
    };
};

export default checkInService;
