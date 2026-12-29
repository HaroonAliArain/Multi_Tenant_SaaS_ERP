import getTenantModel from "../../../core/utils/getTenantModel.js";
import { attendanceSchema } from "../models/attendanceModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import AppError from "../../../core/errors/appError.js";

const checkOutService = async ({ tenantId, tenantConnection, userId, now = new Date() }) => {
    if (!userId) {
        throw new AppError("Authenticated user ID is required", 401, "UNAUTHORIZED");
    }

    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const Attendance = getTenantModel(tenantConnection, "Attendance", attendanceSchema);
    const employee = await Employee.findOne({ tenantId, userId });

    if (!employee || employee.status !== "active") {
        throw new AppError("Active employee profile not found", 404, "NOT_FOUND");
    }

    const checkOut = new Date(now);
    if (Number.isNaN(checkOut.getTime())) {
        throw new AppError("Invalid check-out time", 400, "VALIDATION_ERROR");
    }
    const date = new Date(checkOut);
    date.setUTCHours(0, 0, 0, 0);

    const attendance = await Attendance.findOne({
        tenantId,
        employeeId: employee._id,
        date,
    });

    if (!attendance || !attendance.checkIn) {
        throw new AppError("No check-in found for today", 404, "NOT_FOUND");
    }
    if (attendance.checkOut) {
        throw new AppError("Attendance is already checked out", 409, "CONFLICT");
    }
    if (checkOut <= attendance.checkIn) {
        throw new AppError("Check-out time must be after check-in time", 400, "VALIDATION_ERROR");
    }

    const totalHours = Number(((checkOut.getTime() - attendance.checkIn.getTime()) / 3600000).toFixed(2));
    const updatedAttendance = await Attendance.findOneAndUpdate(
        {
            _id: attendance._id,
            tenantId,
            employeeId: employee._id,
            checkOut: null,
        },
        { $set: { checkOut, totalHours } },
        { new: true }
    );

    if (!updatedAttendance) {
        throw new AppError("Attendance is already checked out", 409, "CONFLICT");
    }

    return {
        attendanceId: updatedAttendance._id,
        employeeId: updatedAttendance.employeeId,
        date: updatedAttendance.date,
        checkIn: updatedAttendance.checkIn,
        checkOut: updatedAttendance.checkOut,
        totalHours: updatedAttendance.totalHours,
        status: updatedAttendance.status,
    };
};

export default checkOutService;
