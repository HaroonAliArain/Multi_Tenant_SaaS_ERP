import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    employeeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Employee",
        required: true,
        index: true,
    },
    date: {
        type: Date,
        required: true,
    },
    checkIn: {
        type: Date,
        default: null,
    },
    checkOut: {
        type: Date,
        default: null,
    },
    totalHours: {
        type: Number,
        default: 0,
        min: 0,
    },
    status: {
        type: String,
        enum: ["present", "absent", "late", "half_day", "on_leave"],
        required: true,
    },
    notes: {
        type: String,
        trim: true,
        maxlength: 500,
        default: "",
    },
}, { timestamps: true });

// One attendance record per employee per date.
attendanceSchema.index(
    { tenantId: 1, employeeId: 1, date: 1 },
    { unique: true }
);

// Useful for tenant-wide date queries.
attendanceSchema.index({ tenantId: 1, date: 1 });

export { attendanceSchema };