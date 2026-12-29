import mongoose from "mongoose";

const leaveSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    employeeId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: "Employee",
        index: true,
    },
    leaveType: {
        type: String,
        required: true,
        enum: ["annual", "sick", "casual", "maternity", "unpaid"],
        trim: true,
    },
    startDate: {
        type: Date,
        required: true,
    },
    endDate: {
        type: Date,
        required: true,
    },
    totalDays: {
        type: Number,
        required: true,
        min: 1,
    },
    reason: {
        type: String,
        required: true,
        trim: true,
    },
    status: {
        type: String,
        required: true,
        enum: ["pending", "approved", "rejected", "cancelled"],
        default: "pending",
        index: true,
    },
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
    },
    approvalNote: {
        type: String,
        trim: true,
        default: null,
    },
    appliedAt: {
        type: Date,
        default: Date.now,
    },
}, { timestamps: true });

leaveSchema.index({ tenantId: 1, employeeId: 1 });            // Tenant + employee queries
leaveSchema.index({ tenantId: 1, status: 1 });                // Tenant + status queries

leaveSchema.index({ tenantId: 1, startDate: 1 });             // Tenant + date queries
leaveSchema.index({ tenantId: 1, endDate: 1 });

export { leaveSchema };