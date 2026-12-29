import mongoose from "mongoose";

const payrollSchema = new mongoose.Schema({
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
    month: {
        type: Number,
        required: true,
        min: 1,
        max: 12,
    },
    year: {
        type: Number,
        required: true,
        min: 2000,
    },
    basicSalary: {
        type: Number,
        required: true,
        min: 0,
    },
    allowances: {
        type: Number,
        default: 0,
        min: 0,
    },
    deductions: {
        type: Number,
        default: 0,
        min: 0,
    },
    overtimePay: {
        type: Number,
        default: 0,
        min: 0,
    },
    totalDaysWorked: {
        type: Number,
        default: 0,
        min: 0,
    },
    totalLeaves: {
        type: Number,
        default: 0,
        min: 0,
    },
    netSalary: {
        type: Number,
        required: true,
        min: 0,
    },
    status: {
        type: String,
        enum: ["draft", "processed", "paid"],
        default: "draft",
        required: true,
    },
    paidAt: {
        type: Date,
        default: null,
    },
}, { timestamps: true });

payrollSchema.index(
    { tenantId: 1, employeeId: 1, month: 1, year: 1 },
    { unique: true }
);

export { payrollSchema };