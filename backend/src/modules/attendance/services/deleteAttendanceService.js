import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { attendanceSchema } from "../models/attendanceModel.js";

import AppError from "../../../core/errors/appError.js";

const deleteAttendanceService = async ({
    attendanceId, tenantId, tenantConnection,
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

    // Delete only from the authenticated tenant.
    const attendance = await Attendance.findOneAndDelete({ _id: attendanceId, tenantId });

    if (!attendance) {
        throw new AppError(
            "Attendance record not found",
            404,
            "NOT_FOUND"
        );
    }

    return { attendanceId: attendance._id };
};

export default deleteAttendanceService;